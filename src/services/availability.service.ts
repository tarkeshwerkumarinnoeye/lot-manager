import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { parsePgDateRange } from "@/lib/utils/dates";
import { mapDatabaseError } from "@/lib/utils/errors";
import type {
  ActiveLotOption,
  CalendarContextData,
  CalendarEventItem,
  CalendarEventKind,
  CalendarVehicleOption,
  LotVisibilityInfo,
} from "@/types/app.types";
import type { Database } from "@/types/database.types";

interface RawActiveLotMembership {
  lot_id: string;
  role: Database["public"]["Enums"]["lot_member_role"];
  lots: { id: string; name: string } | null;
}

interface RawCalendarBooking {
  id: string;
  source_type: Database["public"]["Enums"]["booking_source_type"];
  lot_id: string | null;
  start_date: string;
  end_date: string;
  status: Database["public"]["Enums"]["booking_status"];
  customer_name: string | null;
  customer_phone: string | null;
  notes: string | null;
  lots: { name: string } | null;
  vehicle_reservations: { vehicle_id: string }[] | null;
}

export async function getCalendarContext(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<CalendarContextData> {
  const [membershipsRes, vehiclesRes, lotVehiclesRes] = await Promise.all([
    supabase
      .from("lot_memberships")
      .select("lot_id, role, lots(id, name)")
      .eq("user_id", userId)
      .eq("status", "ACTIVE"),
    supabase
      .from("vehicles")
      .select("id, owner_id, registration_number, vehicle_type, make, model, is_active")
      .order("registration_number", { ascending: true }),
    supabase
      .from("lot_vehicles")
      .select("lot_id, vehicle_id")
      .eq("status", "APPROVED"),
  ]);

  if (membershipsRes.error) throw membershipsRes.error;
  if (vehiclesRes.error) throw vehiclesRes.error;
  if (lotVehiclesRes.error) throw lotVehiclesRes.error;

  const rawMemberships = (membershipsRes.data ??
    []) as unknown as RawActiveLotMembership[];
  const activeLots: ActiveLotOption[] = rawMemberships
    .filter(
      (
        row
      ): row is RawActiveLotMembership & { lots: { id: string; name: string } } =>
        Boolean(row.lots)
    )
    .map((row) => ({
      id: row.lots.id,
      name: row.lots.name,
      role: row.role,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const vehicles: CalendarVehicleOption[] = (vehiclesRes.data ?? []).map((v) => ({
    id: v.id,
    registration_number: v.registration_number,
    vehicle_type: v.vehicle_type,
    make: v.make,
    model: v.model,
    is_own: v.owner_id === userId,
    is_active: v.is_active,
  }));

  const lotVehicleIds: Record<string, string[]> = {};
  for (const lv of lotVehiclesRes.data ?? []) {
    const existing = lotVehicleIds[lv.lot_id] ?? [];
    if (!existing.includes(lv.vehicle_id)) {
      existing.push(lv.vehicle_id);
    }
    lotVehicleIds[lv.lot_id] = existing;
  }

  return {
    activeLots,
    vehicles,
    lotVehicleIds,
  };
}

export async function getLotVisibilityInfo(
  supabase: SupabaseClient<Database>,
  lotId: string,
  userId: string,
  isManager: boolean
): Promise<LotVisibilityInfo> {
  const [settingsRes, overrideRes] = await Promise.all([
    supabase
      .from("lot_settings")
      .select("owners_can_view_other_vehicle_availability")
      .eq("lot_id", lotId)
      .maybeSingle(),
    supabase
      .from("member_permissions")
      .select("can_view_other_vehicle_availability")
      .eq("lot_id", lotId)
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  const lotAllows =
    settingsRes.data?.owners_can_view_other_vehicle_availability ?? false;
  const override =
    overrideRes.data?.can_view_other_vehicle_availability ?? null;

  return {
    isManager,
    lotAllowsOtherAvailability: lotAllows,
    memberOverrideAvailability: override,
    effectiveCanViewOtherAvailability:
      isManager || (override !== null ? override : lotAllows),
  };
}

function mapSourceToKind(
  sourceType: Database["public"]["Enums"]["booking_source_type"],
  status: Database["public"]["Enums"]["booking_status"]
): CalendarEventKind {
  if (status === "CANCELLED") return "CANCELLED";
  if (sourceType === "LOT") return "LOT_BOOKING";
  if (sourceType === "INDEPENDENT") return "INDEPENDENT_BOOKING";
  return "OWNER_BLOCK";
}

export async function loadCalendarEvents(params: {
  supabase: SupabaseClient<Database>;
  userId: string;
  startDate: string;
  endDate: string;
  lotId: string | "ALL";
  activeLots: ActiveLotOption[];
  vehicles: CalendarVehicleOption[];
  lotVehicleIds?: Record<string, string[]>;
}): Promise<CalendarEventItem[]> {
  const {
    supabase,
    userId,
    startDate,
    endDate,
    lotId,
    activeLots,
    vehicles,
    lotVehicleIds,
  } = params;

  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));
  const lotNameMap = new Map(activeLots.map((l) => [l.id, l.name]));
  const ownVehicleIds = vehicles.filter((v) => v.is_own).map((v) => v.id);
  const scopedLotVehicleSet =
    lotId !== "ALL" && lotVehicleIds
      ? new Set(lotVehicleIds[lotId] ?? [])
      : null;

  // 1. Creator's own bookings overlapping [startDate, endDate]
  let bookingsQuery = supabase
    .from("bookings")
    .select(
      "id, source_type, lot_id, start_date, end_date, status, customer_name, customer_phone, notes, lots(name), vehicle_reservations(vehicle_id)"
    )
    .eq("created_by", userId)
    .lte("start_date", endDate)
    .gte("end_date", startDate);

  if (lotId !== "ALL") {
    bookingsQuery = bookingsQuery.or(`lot_id.eq.${lotId},lot_id.is.null`);
  }

  // 2. Own vehicles' reservations (includes lot bookings created by managers on user's vehicles)
  const ownReservationsPromise =
    ownVehicleIds.length > 0
      ? supabase
          .from("vehicle_reservations")
          .select("id, vehicle_id, booking_id, booking_period, status")
          .in("vehicle_id", ownVehicleIds)
      : Promise.resolve({ data: [], error: null });

  // 3. Permitted lot availability via get_vehicle_availability RPC
  const targetLots =
    lotId === "ALL"
      ? activeLots
      : activeLots.filter((l) => l.id === lotId);

  const availabilityPromises = targetLots.map((lot) =>
    supabase
      .rpc("get_vehicle_availability", {
        p_lot_id: lot.id,
        p_start_date: startDate,
        p_end_date: endDate,
      })
      .then((res) => ({ lotId: lot.id, data: res.data ?? [], error: res.error }))
  );

  const [bookingsRes, ownReservationsRes, availabilityResults] =
    await Promise.all([
      bookingsQuery,
      ownReservationsPromise,
      Promise.all(availabilityPromises),
    ]);

  if (bookingsRes.error) throw bookingsRes.error;
  if (ownReservationsRes.error) throw ownReservationsRes.error;
  for (const avail of availabilityResults) {
    if (avail.error) throw avail.error;
  }

  const events: CalendarEventItem[] = [];
  // Track (vehicle_id, start_date, end_date, status) already represented by rich own-booking records
  const coveredKeys = new Set<string>();

  const rawBookings = (bookingsRes.data ?? []) as unknown as RawCalendarBooking[];
  for (const booking of rawBookings) {
    const vehicleEntries = booking.vehicle_reservations ?? [];
    for (const vr of vehicleEntries) {
      const vInfo = vehicleMap.get(vr.vehicle_id);
      if (
        lotId !== "ALL" &&
        booking.lot_id !== lotId &&
        scopedLotVehicleSet &&
        !scopedLotVehicleSet.has(vr.vehicle_id)
      ) {
        continue;
      }

      const dedupeKey = `${vr.vehicle_id}:${booking.start_date}:${booking.end_date}:${booking.status}`;
      coveredKeys.add(dedupeKey);

      const isOwnerBlock = booking.source_type === "OWNER_BLOCK";
      events.push({
        id: `booking-${booking.id}-${vr.vehicle_id}`,
        kind: mapSourceToKind(booking.source_type, booking.status),
        status: booking.status,
        start_date: booking.start_date,
        end_date_inclusive: booking.end_date,
        vehicle_id: vr.vehicle_id,
        vehicle_label:
          vInfo?.registration_number ?? `Vehicle #${vr.vehicle_id.slice(0, 8)}`,
        vehicle_type: vInfo?.vehicle_type ?? null,
        lot_id: booking.lot_id,
        lot_name:
          booking.lots?.name ??
          (booking.lot_id ? (lotNameMap.get(booking.lot_id) ?? null) : null),
        booking_id: booking.id,
        is_own_booking: true,
        customer_name: isOwnerBlock ? null : booking.customer_name,
        customer_phone: isOwnerBlock ? null : booking.customer_phone,
        notes: booking.notes,
      });
    }
  }

  // Merge permitted lot availability returned by get_vehicle_availability RPC
  for (const avail of availabilityResults) {
    const currentLotName = lotNameMap.get(avail.lotId) ?? null;
    for (const row of avail.data) {
      const dedupeKey = `${row.vehicle_id}:${row.booking_start}:${row.booking_end_inclusive}:${row.reservation_status}`;
      if (coveredKeys.has(dedupeKey)) {
        continue;
      }
      coveredKeys.add(dedupeKey);

      const vInfo = vehicleMap.get(row.vehicle_id);
      events.push({
        id: `avail-${avail.lotId}-${row.vehicle_id}-${row.booking_start}-${row.booking_end_inclusive}`,
        kind:
          row.reservation_status === "CANCELLED"
            ? "CANCELLED"
            : "SHARED_RESERVATION",
        status: row.reservation_status,
        start_date: row.booking_start,
        end_date_inclusive: row.booking_end_inclusive,
        vehicle_id: row.vehicle_id,
        vehicle_label:
          vInfo?.registration_number ??
          `Lot Vehicle #${row.vehicle_id.slice(0, 8)}`,
        vehicle_type: vInfo?.vehicle_type ?? null,
        lot_id: avail.lotId,
        lot_name: currentLotName,
        booking_id: null,
        is_own_booking: false,
        customer_name: null,
        customer_phone: null,
        notes: null,
      });
    }
  }

  // Merge own vehicle reservations created by managers (if not already covered)
  for (const res of ownReservationsRes.data ?? []) {
    if (scopedLotVehicleSet && !scopedLotVehicleSet.has(res.vehicle_id)) {
      continue;
    }
    const parsed = parsePgDateRange(res.booking_period);
    if (!parsed) continue;
    if (parsed.startDate > endDate || parsed.endDateInclusive < startDate) {
      continue;
    }

    const dedupeKey = `${res.vehicle_id}:${parsed.startDate}:${parsed.endDateInclusive}:${res.status}`;
    if (coveredKeys.has(dedupeKey)) {
      continue;
    }
    coveredKeys.add(dedupeKey);

    const vInfo = vehicleMap.get(res.vehicle_id);
    events.push({
      id: `res-${res.id}`,
      kind: res.status === "CANCELLED" ? "CANCELLED" : "SHARED_RESERVATION",
      status: res.status,
      start_date: parsed.startDate,
      end_date_inclusive: parsed.endDateInclusive,
      vehicle_id: res.vehicle_id,
      vehicle_label:
        vInfo?.registration_number ?? `Vehicle #${res.vehicle_id.slice(0, 8)}`,
      vehicle_type: vInfo?.vehicle_type ?? null,
      lot_id: null,
      lot_name: null,
      booking_id: null,
      is_own_booking: false,
      customer_name: null,
      customer_phone: null,
      notes: null,
    });
  }

  return events.sort((a, b) => {
    if (a.start_date !== b.start_date) {
      return a.start_date.localeCompare(b.start_date);
    }
    return a.vehicle_label.localeCompare(b.vehicle_label);
  });
}

export async function fetchClientCalendarEvents(params: {
  userId: string;
  startDate: string;
  endDate: string;
  lotId: string | "ALL";
  activeLots: ActiveLotOption[];
  vehicles: CalendarVehicleOption[];
  lotVehicleIds?: Record<string, string[]>;
}): Promise<{ ok: boolean; events: CalendarEventItem[]; error?: string }> {
  try {
    const supabase = createClient();
    const events = await loadCalendarEvents({
      supabase,
      ...params,
    });
    return { ok: true, events };
  } catch (err) {
    return {
      ok: false,
      events: [],
      error: mapDatabaseError(err).message,
    };
  }
}
