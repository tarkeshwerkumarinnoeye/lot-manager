import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { parsePgDateRange } from "@/lib/utils/dates";
import { mapDatabaseError } from "@/lib/utils/errors";
import type {
  AvailabilityConflictRow,
  BookingListItem,
  BookingVehicleSummary,
  SelectableLotVehicle,
  SubmittableVehicleOption,
} from "@/types/app.types";
import type { Database } from "@/types/database.types";

export interface BookingActionResult {
  ok: boolean;
  bookingId?: string;
  isConflict?: boolean;
  error?: string;
}

interface RawBookingRow {
  id: string;
  source_type: Database["public"]["Enums"]["booking_source_type"];
  lot_id: string | null;
  created_by: string;
  start_date: string;
  end_date: string;
  status: Database["public"]["Enums"]["booking_status"];
  customer_name: string | null;
  customer_phone: string | null;
  notes: string | null;
  created_at: string;
  cancelled_at: string | null;
  lots: { name: string } | null;
  vehicle_reservations:
    | {
        id: string;
        vehicle_id: string;
        vehicles: {
          id: string;
          registration_number: string;
          vehicle_type: string;
          make: string | null;
          model: string | null;
        } | null;
      }[]
    | null;
}

interface RawApprovedLotVehicle {
  vehicle_id: string;
  vehicles: {
    id: string;
    registration_number: string;
    vehicle_type: string;
    make: string | null;
    model: string | null;
    color: string | null;
    seat_count: number | null;
    is_active: boolean;
  } | null;
}

export async function getUserBookings(
  supabase: SupabaseClient<Database>,
  userId: string,
  lotIdFilter?: string
): Promise<BookingListItem[]> {
  let query = supabase
    .from("bookings")
    .select(
      "id, source_type, lot_id, created_by, start_date, end_date, status, customer_name, customer_phone, notes, created_at, cancelled_at, lots(name), vehicle_reservations(id, vehicle_id, vehicles(id, registration_number, vehicle_type, make, model))"
    )
    .eq("created_by", userId)
    .order("start_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (lotIdFilter) {
    query = query.eq("lot_id", lotIdFilter);
  }

  const { data, error } = await query;
  if (error) {
    throw error;
  }

  const rows = (data ?? []) as unknown as RawBookingRow[];
  return rows.map((row) => {
    const vehicles: BookingVehicleSummary[] = (row.vehicle_reservations ?? []).map(
      (res) => ({
        vehicle_id: res.vehicle_id,
        registration_number: res.vehicles?.registration_number ?? null,
        vehicle_type: res.vehicles?.vehicle_type ?? null,
        make: res.vehicles?.make ?? null,
        model: res.vehicles?.model ?? null,
      })
    );

    return {
      id: row.id,
      source_type: row.source_type,
      lot_id: row.lot_id,
      lot_name: row.lots?.name ?? null,
      created_by: row.created_by,
      start_date: row.start_date,
      end_date: row.end_date,
      status: row.status,
      customer_name: row.customer_name,
      customer_phone: row.customer_phone,
      notes: row.notes,
      created_at: row.created_at,
      cancelled_at: row.cancelled_at,
      vehicles,
    };
  });
}

export async function getApprovedActiveLotVehicles(
  supabase: SupabaseClient<Database>,
  lotId: string
): Promise<SelectableLotVehicle[]> {
  const { data, error } = await supabase
    .from("lot_vehicles")
    .select(
      "vehicle_id, vehicles(id, registration_number, vehicle_type, make, model, color, seat_count, is_active)"
    )
    .eq("lot_id", lotId)
    .eq("status", "APPROVED");

  if (error) {
    throw error;
  }

  const rows = (data ?? []) as unknown as RawApprovedLotVehicle[];
  return rows
    .filter(
      (
        row
      ): row is RawApprovedLotVehicle & {
        vehicles: NonNullable<RawApprovedLotVehicle["vehicles"]>;
      } => Boolean(row.vehicles && row.vehicles.is_active)
    )
    .map((row) => ({
      id: row.vehicles.id,
      registration_number: row.vehicles.registration_number,
      vehicle_type: row.vehicles.vehicle_type,
      make: row.vehicles.make,
      model: row.vehicles.model,
      color: row.vehicles.color,
      seat_count: row.vehicles.seat_count,
    }))
    .sort((a, b) => a.registration_number.localeCompare(b.registration_number));
}

export async function getOwnActiveVehiclesForBooking(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<SubmittableVehicleOption[]> {
  const { data, error } = await supabase
    .from("vehicles")
    .select("id, registration_number, vehicle_type, make, model")
    .eq("owner_id", userId)
    .eq("is_active", true)
    .order("registration_number", { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function fetchLotAvailabilityConflicts(
  lotId: string,
  startDate: string,
  endDate: string
): Promise<{ ok: boolean; conflicts: AvailabilityConflictRow[]; error?: string }> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase.rpc("get_vehicle_availability", {
      p_lot_id: lotId,
      p_start_date: startDate,
      p_end_date: endDate,
    });

    if (error) {
      return {
        ok: false,
        conflicts: [],
        error: mapDatabaseError(error).message,
      };
    }

    return { ok: true, conflicts: data ?? [] };
  } catch (err) {
    return {
      ok: false,
      conflicts: [],
      error: mapDatabaseError(err).message,
    };
  }
}

export async function checkOwnVehicleDateConflicts(
  vehicleId: string,
  startDate: string,
  endDate: string
): Promise<{ hasConflict: boolean; conflictRanges: { start: string; end: string }[] }> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("vehicle_reservations")
      .select("booking_period, status")
      .eq("vehicle_id", vehicleId)
      .eq("status", "ACTIVE");

    if (error || !data) {
      return { hasConflict: false, conflictRanges: [] };
    }

    const conflictRanges: { start: string; end: string }[] = [];
    for (const row of data) {
      const parsed = parsePgDateRange(row.booking_period);
      if (!parsed) continue;
      if (parsed.startDate <= endDate && parsed.endDateInclusive >= startDate) {
        conflictRanges.push({
          start: parsed.startDate,
          end: parsed.endDateInclusive,
        });
      }
    }

    return {
      hasConflict: conflictRanges.length > 0,
      conflictRanges,
    };
  } catch {
    return { hasConflict: false, conflictRanges: [] };
  }
}

export async function createLotBooking(input: {
  lotId: string;
  vehicleIds: string[];
  startDate: string;
  endDate: string;
  customerName: string;
  customerPhone: string;
  notes?: string;
}): Promise<BookingActionResult> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase.rpc("create_lot_booking", {
      p_lot_id: input.lotId,
      p_vehicle_ids: input.vehicleIds,
      p_start_date: input.startDate,
      p_end_date: input.endDate,
      p_customer_name: input.customerName.trim(),
      p_customer_phone: input.customerPhone.trim(),
      p_notes: input.notes?.trim() || undefined,
    });

    if (error) {
      const mapped = mapDatabaseError(error);
      return {
        ok: false,
        isConflict: error.code === "23P01",
        error: mapped.message,
      };
    }

    return { ok: true, bookingId: data };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}

export async function createIndependentBooking(input: {
  vehicleId: string;
  startDate: string;
  endDate: string;
  customerName: string;
  customerPhone?: string;
  notes?: string;
}): Promise<BookingActionResult> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase.rpc("create_independent_booking", {
      p_vehicle_id: input.vehicleId,
      p_start_date: input.startDate,
      p_end_date: input.endDate,
      p_customer_name: input.customerName.trim(),
      p_customer_phone: input.customerPhone?.trim() || undefined,
      p_notes: input.notes?.trim() || undefined,
    });

    if (error) {
      const mapped = mapDatabaseError(error);
      return {
        ok: false,
        isConflict: error.code === "23P01",
        error: mapped.message,
      };
    }

    return { ok: true, bookingId: data };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}

export async function createOwnerBlock(input: {
  vehicleId: string;
  startDate: string;
  endDate: string;
  notes?: string;
}): Promise<BookingActionResult> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase.rpc("create_owner_block", {
      p_vehicle_id: input.vehicleId,
      p_start_date: input.startDate,
      p_end_date: input.endDate,
      p_notes: input.notes?.trim() || undefined,
    });

    if (error) {
      const mapped = mapDatabaseError(error);
      return {
        ok: false,
        isConflict: error.code === "23P01",
        error: mapped.message,
      };
    }

    return { ok: true, bookingId: data };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}

export async function cancelBooking(
  bookingId: string
): Promise<BookingActionResult> {
  try {
    const supabase = createClient();
    const { error } = await supabase.rpc("cancel_booking", {
      p_booking_id: bookingId,
    });

    if (error) {
      return { ok: false, error: mapDatabaseError(error).message };
    }

    return { ok: true, bookingId };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}
