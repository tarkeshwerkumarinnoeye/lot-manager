import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { parsePgDateRange } from "@/lib/utils/dates";
import { mapDatabaseError } from "@/lib/utils/errors";
import type {
  ActiveLotOption,
  VehicleDetailData,
  VehicleLotAssociation,
  VehicleReservationSummary,
  VehicleWithLots,
} from "@/types/app.types";
import type { Database } from "@/types/database.types";
import type { VehicleFormValues } from "@/lib/validations/vehicle";

export interface VehicleActionResult {
  ok: boolean;
  vehicleId?: string;
  error?: string;
}

interface RawLotVehicleRow {
  id: string;
  lot_id: string;
  vehicle_id: string;
  status: Database["public"]["Enums"]["lot_vehicle_status"];
  submitted_at: string;
  reviewed_at: string | null;
  lots: { name: string } | null;
}

interface RawActiveMembershipRow {
  lot_id: string;
  role: Database["public"]["Enums"]["lot_member_role"];
  lots: { id: string; name: string } | null;
}

function mapLotAssociation(row: RawLotVehicleRow): VehicleLotAssociation {
  return {
    id: row.id,
    lot_id: row.lot_id,
    lot_name: row.lots?.name ?? "Previous Lot",
    status: row.status,
    submitted_at: row.submitted_at,
    reviewed_at: row.reviewed_at,
  };
}

export async function getActiveLotsForUser(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<ActiveLotOption[]> {
  const { data, error } = await supabase
    .from("lot_memberships")
    .select("lot_id, role, lots(id, name)")
    .eq("user_id", userId)
    .eq("status", "ACTIVE");

  if (error) {
    throw error;
  }

  const rows = (data ?? []) as unknown as RawActiveMembershipRow[];
  return rows
    .filter((row): row is RawActiveMembershipRow & { lots: { id: string; name: string } } =>
      Boolean(row.lots)
    )
    .map((row) => ({
      id: row.lots.id,
      name: row.lots.name,
      role: row.role,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getOwnedVehicles(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<{
  vehicles: VehicleWithLots[];
  activeLots: ActiveLotOption[];
}> {
  const [vehiclesRes, lotVehiclesRes, activeLots] = await Promise.all([
    supabase
      .from("vehicles")
      .select("*")
      .eq("owner_id", userId)
      .order("is_active", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("lot_vehicles")
      .select("id, lot_id, vehicle_id, status, submitted_at, reviewed_at, lots(name)")
      .order("submitted_at", { ascending: false }),
    getActiveLotsForUser(supabase, userId),
  ]);

  if (vehiclesRes.error) {
    throw vehiclesRes.error;
  }
  if (lotVehiclesRes.error) {
    throw lotVehiclesRes.error;
  }

  const associationsByVehicle = new Map<string, VehicleLotAssociation[]>();
  const rawAssociations = (lotVehiclesRes.data ?? []) as unknown as RawLotVehicleRow[];

  for (const row of rawAssociations) {
    const existing = associationsByVehicle.get(row.vehicle_id) ?? [];
    existing.push(mapLotAssociation(row));
    associationsByVehicle.set(row.vehicle_id, existing);
  }

  const vehicles: VehicleWithLots[] = (vehiclesRes.data ?? []).map((vehicle) => ({
    ...vehicle,
    lot_associations: associationsByVehicle.get(vehicle.id) ?? [],
  }));

  return { vehicles, activeLots };
}

export async function getOwnedVehicleById(
  supabase: SupabaseClient<Database>,
  userId: string,
  vehicleId: string
): Promise<VehicleDetailData | null> {
  const { data: vehicle, error: vehicleError } = await supabase
    .from("vehicles")
    .select("*")
    .eq("id", vehicleId)
    .eq("owner_id", userId)
    .maybeSingle();

  if (vehicleError) {
    // Invalid UUID format in route segment (Postgres 22P02) should behave as not found.
    if (vehicleError.code === "22P02") {
      return null;
    }
    throw vehicleError;
  }

  if (!vehicle) {
    return null;
  }

  const [lotVehiclesRes, reservationsRes, activeLots] = await Promise.all([
    supabase
      .from("lot_vehicles")
      .select("id, lot_id, vehicle_id, status, submitted_at, reviewed_at, lots(name)")
      .eq("vehicle_id", vehicle.id)
      .order("submitted_at", { ascending: false }),
    supabase
      .from("vehicle_reservations")
      .select("id, booking_id, booking_period, status, created_at")
      .eq("vehicle_id", vehicle.id)
      .order("created_at", { ascending: false })
      .limit(20),
    getActiveLotsForUser(supabase, userId),
  ]);

  if (lotVehiclesRes.error) {
    throw lotVehiclesRes.error;
  }
  if (reservationsRes.error) {
    throw reservationsRes.error;
  }

  const rawAssociations = (lotVehiclesRes.data ?? []) as unknown as RawLotVehicleRow[];
  const lotAssociations = rawAssociations.map(mapLotAssociation);

  const reservations: VehicleReservationSummary[] = [];
  for (const res of reservationsRes.data ?? []) {
    const parsed = parsePgDateRange(res.booking_period);
    if (!parsed) continue;
    reservations.push({
      id: res.id,
      booking_id: res.booking_id,
      start_date: parsed.startDate,
      end_date_inclusive: parsed.endDateInclusive,
      status: res.status,
      created_at: res.created_at,
    });
  }

  return {
    vehicle: {
      ...vehicle,
      lot_associations: lotAssociations,
    },
    activeLots,
    reservations,
  };
}

function toNullableText(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed.length > 0 ? trimmed : null;
}

function toNullableSeatCount(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function createVehicle(
  values: VehicleFormValues
): Promise<VehicleActionResult> {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        ok: false,
        error: "Your session has expired. Please sign in again.",
      };
    }

    const { data, error } = await supabase
      .from("vehicles")
      .insert({
        owner_id: user.id,
        registration_number: values.registration_number.trim().toUpperCase(),
        vehicle_type: values.vehicle_type.trim(),
        make: toNullableText(values.make),
        model: toNullableText(values.model),
        color: toNullableText(values.color),
        seat_count: toNullableSeatCount(values.seat_count),
        notes: toNullableText(values.notes),
      })
      .select("id")
      .single();

    if (error) {
      if (error.code === "23505") {
        return {
          ok: false,
          error: "A vehicle with this registration number is already registered.",
        };
      }
      return { ok: false, error: mapDatabaseError(error).message };
    }

    return { ok: true, vehicleId: data.id };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}

export async function updateVehicle(
  vehicleId: string,
  values: VehicleFormValues
): Promise<VehicleActionResult> {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        ok: false,
        error: "Your session has expired. Please sign in again.",
      };
    }

    // Explicitly update normal vehicle details only — never owner_id, is_active, or archived_at.
    const { data, error } = await supabase
      .from("vehicles")
      .update({
        registration_number: values.registration_number.trim().toUpperCase(),
        vehicle_type: values.vehicle_type.trim(),
        make: toNullableText(values.make),
        model: toNullableText(values.model),
        color: toNullableText(values.color),
        seat_count: toNullableSeatCount(values.seat_count),
        notes: toNullableText(values.notes),
      })
      .eq("id", vehicleId)
      .eq("owner_id", user.id)
      .eq("is_active", true)
      .select("id")
      .maybeSingle();

    if (error) {
      if (error.code === "23505") {
        return {
          ok: false,
          error: "A vehicle with this registration number is already registered.",
        };
      }
      return { ok: false, error: mapDatabaseError(error).message };
    }

    if (!data) {
      return {
        ok: false,
        error: "This vehicle could not be updated. It may be archived or unavailable.",
      };
    }

    return { ok: true, vehicleId: data.id };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}

export async function archiveVehicle(
  vehicleId: string
): Promise<VehicleActionResult> {
  try {
    const supabase = createClient();
    const { error } = await supabase.rpc("archive_vehicle", {
      p_vehicle_id: vehicleId,
    });

    if (error) {
      return { ok: false, error: mapDatabaseError(error).message };
    }

    return { ok: true, vehicleId };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}

export async function submitVehicleToLot(
  lotId: string,
  vehicleId: string
): Promise<VehicleActionResult> {
  try {
    const supabase = createClient();
    const { error } = await supabase.rpc("submit_vehicle_to_lot", {
      p_lot_id: lotId,
      p_vehicle_id: vehicleId,
    });

    if (error) {
      return { ok: false, error: mapDatabaseError(error).message };
    }

    return { ok: true, vehicleId };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}
