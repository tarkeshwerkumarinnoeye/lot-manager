import type { SupabaseClient } from "@supabase/supabase-js";
import { format } from "date-fns";
import { createClient } from "@/lib/supabase/client";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getOwnerVehicleLotBookings } from "@/services/booking.service";
import type {
  LotMemberItem,
  LotOverviewStats,
  LotShellData,
  LotVehicleItem,
  SubmittableVehicleOption,
  UserActiveLotItem,
  UserLotsOverviewData,
  UserMembershipRequestItem,
} from "@/types/app.types";
import type { Database } from "@/types/database.types";

export interface LotActionResult {
  ok: boolean;
  id?: string;
  error?: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface RawMembershipWithLot {
  id: string;
  lot_id: string;
  role: Database["public"]["Enums"]["lot_member_role"];
  status: Database["public"]["Enums"]["membership_status"];
  requested_at: string;
  reviewed_at: string | null;
  lots: { id: string; name: string; created_at: string } | null;
}

interface RawLotVehicleWithDetails {
  id: string;
  lot_id: string;
  vehicle_id: string;
  status: Database["public"]["Enums"]["lot_vehicle_status"];
  submitted_by: string;
  submitted_at: string;
  reviewed_at: string | null;
  profiles: {
    full_name: string | null;
    phone: string | null;
  } | null;
  vehicles: {
    id: string;
    owner_id: string;
    registration_number: string;
    vehicle_type: string;
    make: string | null;
    model: string | null;
    color: string | null;
    seat_count: number | null;
    is_active: boolean;
  } | null;
}

interface RawLotMemberWithProfile {
  id: string;
  lot_id: string;
  user_id: string;
  role: Database["public"]["Enums"]["lot_member_role"];
  status: Database["public"]["Enums"]["membership_status"];
  requested_at: string;
  reviewed_at: string | null;
  profiles: {
    full_name: string | null;
    phone: string | null;
  } | null;
}

export async function getUserLotsOverview(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<UserLotsOverviewData> {
  const { data: membershipsData, error: membershipsError } = await supabase
    .from("lot_memberships")
    .select("id, lot_id, role, status, requested_at, reviewed_at, lots(id, name, created_at)")
    .eq("user_id", userId)
    .order("requested_at", { ascending: false });

  if (membershipsError) {
    throw membershipsError;
  }

  const memberships = (membershipsData ?? []) as unknown as RawMembershipWithLot[];

  const activeMemberships = memberships.filter(
    (m): m is RawMembershipWithLot & { lots: { id: string; name: string; created_at: string } } =>
      m.status === "ACTIVE" && Boolean(m.lots)
  );

  const otherRequests: UserMembershipRequestItem[] = memberships
    .filter((m) => m.status !== "ACTIVE")
    .map((m) => ({
      id: m.id,
      lot_id: m.lot_id,
      lot_name: m.lots?.name ?? null,
      role: m.role,
      status: m.status,
      requested_at: m.requested_at,
      reviewed_at: m.reviewed_at,
    }));

  if (activeMemberships.length === 0) {
    return { activeLots: [], otherRequests };
  }

  const activeLotIds = activeMemberships.map((m) => m.lot_id);
  const managedLotIds = activeMemberships
    .filter((m) => m.role === "MANAGER")
    .map((m) => m.lot_id);

  const [lotVehiclesRes, managedMembershipsRes] = await Promise.all([
    supabase
      .from("lot_vehicles")
      .select("lot_id, status")
      .in("lot_id", activeLotIds),
    managedLotIds.length > 0
      ? supabase
          .from("lot_memberships")
          .select("lot_id, status")
          .in("lot_id", managedLotIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (lotVehiclesRes.error) {
    throw lotVehiclesRes.error;
  }
  if (managedMembershipsRes.error) {
    throw managedMembershipsRes.error;
  }

  const approvedVehiclesByLot = new Map<string, number>();
  const pendingVehiclesByLot = new Map<string, number>();
  for (const row of lotVehiclesRes.data ?? []) {
    if (row.status === "APPROVED") {
      approvedVehiclesByLot.set(
        row.lot_id,
        (approvedVehiclesByLot.get(row.lot_id) ?? 0) + 1
      );
    } else if (row.status === "PENDING") {
      pendingVehiclesByLot.set(
        row.lot_id,
        (pendingVehiclesByLot.get(row.lot_id) ?? 0) + 1
      );
    }
  }

  const activeMembersByLot = new Map<string, number>();
  const pendingMembersByLot = new Map<string, number>();
  for (const row of managedMembershipsRes.data ?? []) {
    if (row.status === "ACTIVE") {
      activeMembersByLot.set(
        row.lot_id,
        (activeMembersByLot.get(row.lot_id) ?? 0) + 1
      );
    } else if (row.status === "PENDING") {
      pendingMembersByLot.set(
        row.lot_id,
        (pendingMembersByLot.get(row.lot_id) ?? 0) + 1
      );
    }
  }

  const activeLots: UserActiveLotItem[] = activeMemberships
    .map((m) => {
      const isManager = m.role === "MANAGER";
      return {
        membership_id: m.id,
        lot_id: m.lot_id,
        lot_name: m.lots.name,
        role: m.role,
        status: m.status,
        approved_vehicle_count: approvedVehiclesByLot.get(m.lot_id) ?? 0,
        active_member_count: isManager
          ? (activeMembersByLot.get(m.lot_id) ?? 1)
          : null,
        pending_requests_count: isManager
          ? (pendingMembersByLot.get(m.lot_id) ?? 0) +
            (pendingVehiclesByLot.get(m.lot_id) ?? 0)
          : 0,
        created_at: m.lots.created_at,
      };
    })
    .sort((a, b) => a.lot_name.localeCompare(b.lot_name));

  return { activeLots, otherRequests };
}

export async function getUserMembershipHistory(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<UserMembershipRequestItem[]> {
  const { data, error } = await supabase
    .from("lot_memberships")
    .select("id, lot_id, role, status, requested_at, reviewed_at, lots(id, name, created_at)")
    .eq("user_id", userId)
    .order("requested_at", { ascending: false });

  if (error) {
    throw error;
  }

  const rows = (data ?? []) as unknown as RawMembershipWithLot[];
  return rows.map((row) => ({
    id: row.id,
    lot_id: row.lot_id,
    lot_name: row.lots?.name ?? null,
    role: row.role,
    status: row.status,
    requested_at: row.requested_at,
    reviewed_at: row.reviewed_at,
  }));
}

export async function getLotShellData(
  supabase: SupabaseClient<Database>,
  userId: string,
  lotId: string
): Promise<LotShellData | null> {
  if (!UUID_REGEX.test(lotId)) {
    return null;
  }

  const [lotRes, membershipRes] = await Promise.all([
    supabase.from("lots").select("*").eq("id", lotId).maybeSingle(),
    supabase
      .from("lot_memberships")
      .select("id, role, status")
      .eq("lot_id", lotId)
      .eq("user_id", userId)
      .eq("status", "ACTIVE")
      .maybeSingle(),
  ]);

  if (lotRes.error) {
    throw lotRes.error;
  }
  if (membershipRes.error) {
    throw membershipRes.error;
  }

  if (!lotRes.data || !membershipRes.data) {
    return null;
  }

  return {
    lot: lotRes.data,
    membership: membershipRes.data,
    isManager: membershipRes.data.role === "MANAGER",
  };
}

export async function getLotOverviewStats(
  supabase: SupabaseClient<Database>,
  lotId: string,
  userId: string,
  isManager: boolean
): Promise<LotOverviewStats> {
  const todayIso = format(new Date(), "yyyy-MM-dd");

  const [
    approvedVehiclesRes,
    pendingVehiclesRes,
    upcomingBookingsRes,
    activeMembersRes,
    pendingMembersRes,
    ownerVehicleLotBookings,
  ] = await Promise.all([
    supabase
      .from("lot_vehicles")
      .select("id", { count: "exact", head: true })
      .eq("lot_id", lotId)
      .eq("status", "APPROVED"),
    supabase
      .from("lot_vehicles")
      .select("id", { count: "exact", head: true })
      .eq("lot_id", lotId)
      .eq("status", "PENDING"),
    supabase
      .from("bookings")
      .select("id")
      .eq("lot_id", lotId)
      .eq("created_by", userId)
      .eq("status", "ACTIVE")
      .gte("end_date", todayIso),
    isManager
      ? supabase
          .from("lot_memberships")
          .select("id", { count: "exact", head: true })
          .eq("lot_id", lotId)
          .eq("status", "ACTIVE")
      : Promise.resolve({ count: null, error: null }),
    isManager
      ? supabase
          .from("lot_memberships")
          .select("id", { count: "exact", head: true })
          .eq("lot_id", lotId)
          .eq("status", "PENDING")
      : Promise.resolve({ count: 0, error: null }),
    getOwnerVehicleLotBookings(supabase, userId, new Set(), lotId),
  ]);

  if (approvedVehiclesRes.error) throw approvedVehiclesRes.error;
  if (pendingVehiclesRes.error) throw pendingVehiclesRes.error;
  if (upcomingBookingsRes.error) throw upcomingBookingsRes.error;
  if (activeMembersRes.error) throw activeMembersRes.error;
  if (pendingMembersRes.error) throw pendingMembersRes.error;

  const ownUpcomingIds = new Set(
    (upcomingBookingsRes.data ?? []).map((row) => row.id)
  );
  const ownerUpcomingInLot = ownerVehicleLotBookings.filter(
    (b) =>
      b.status === "ACTIVE" &&
      b.end_date >= todayIso &&
      !ownUpcomingIds.has(b.id)
  ).length;

  return {
    activeMemberCount: isManager ? (activeMembersRes.count ?? 0) : null,
    approvedVehicleCount: approvedVehiclesRes.count ?? 0,
    pendingMembershipCount: isManager ? (pendingMembersRes.count ?? 0) : 0,
    pendingVehicleCount: pendingVehiclesRes.count ?? 0,
    upcomingBookingCount: ownUpcomingIds.size + ownerUpcomingInLot,
  };
}

export async function getLotVehiclesData(
  supabase: SupabaseClient<Database>,
  lotId: string,
  userId: string
): Promise<{
  lotVehicles: LotVehicleItem[];
  ownActiveVehicles: SubmittableVehicleOption[];
}> {
  const [lotVehiclesRes, ownVehiclesRes] = await Promise.all([
    supabase
      .from("lot_vehicles")
      .select(
        "id, lot_id, vehicle_id, status, submitted_by, submitted_at, reviewed_at, profiles!lot_vehicles_submitted_by_fkey(full_name, phone), vehicles(id, owner_id, registration_number, vehicle_type, make, model, color, seat_count, is_active)"
      )
      .eq("lot_id", lotId)
      .order("submitted_at", { ascending: false }),
    supabase
      .from("vehicles")
      .select("id, registration_number, vehicle_type, make, model")
      .eq("owner_id", userId)
      .eq("is_active", true)
      .order("registration_number", { ascending: true }),
  ]);

  if (lotVehiclesRes.error) throw lotVehiclesRes.error;
  if (ownVehiclesRes.error) throw ownVehiclesRes.error;

  const rawRows = (lotVehiclesRes.data ?? []) as unknown as RawLotVehicleWithDetails[];
  const lotVehicles: LotVehicleItem[] = rawRows.map((row) => ({
    id: row.id,
    lot_id: row.lot_id,
    vehicle_id: row.vehicle_id,
    status: row.status,
    submitted_by: row.submitted_by,
    submitted_at: row.submitted_at,
    reviewed_at: row.reviewed_at,
    is_own_vehicle:
      row.submitted_by === userId || row.vehicles?.owner_id === userId,
    owner_profile: row.profiles,
    vehicle: row.vehicles
      ? {
          id: row.vehicles.id,
          registration_number: row.vehicles.registration_number,
          vehicle_type: row.vehicles.vehicle_type,
          make: row.vehicles.make,
          model: row.vehicles.model,
          color: row.vehicles.color,
          seat_count: row.vehicles.seat_count,
          is_active: row.vehicles.is_active,
        }
      : null,
  }));

  return {
    lotVehicles,
    ownActiveVehicles: ownVehiclesRes.data ?? [],
  };
}

export async function getLotMembersData(
  supabase: SupabaseClient<Database>,
  lotId: string,
  userId: string
): Promise<LotMemberItem[]> {
  const { data, error } = await supabase
    .from("lot_memberships")
    .select(
      "id, lot_id, user_id, role, status, requested_at, reviewed_at, profiles!lot_memberships_user_id_fkey(full_name, phone)"
    )
    .eq("lot_id", lotId)
    .order("requested_at", { ascending: false });

  if (error) {
    throw error;
  }

  const rows = (data ?? []) as unknown as RawLotMemberWithProfile[];
  return rows.map((row) => ({
    id: row.id,
    lot_id: row.lot_id,
    user_id: row.user_id,
    role: row.role,
    status: row.status,
    requested_at: row.requested_at,
    reviewed_at: row.reviewed_at,
    is_current_user: row.user_id === userId,
    profile: row.profiles,
  }));
}

export async function createLot(name: string): Promise<LotActionResult> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase.rpc("create_lot", {
      p_name: name.trim(),
    });

    if (error) {
      return { ok: false, error: mapDatabaseError(error).message };
    }

    return { ok: true, id: data };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}

export async function requestToJoinLot(
  lotId: string
): Promise<LotActionResult> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase.rpc("request_to_join_lot", {
      p_lot_id: lotId.trim(),
    });

    if (error) {
      return { ok: false, error: mapDatabaseError(error).message };
    }

    return { ok: true, id: data };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}

export async function reviewLotMembership(
  membershipId: string,
  approve: boolean
): Promise<LotActionResult> {
  try {
    const supabase = createClient();
    const { error } = await supabase.rpc("review_lot_membership", {
      p_membership_id: membershipId,
      p_approve: approve,
    });

    if (error) {
      return { ok: false, error: mapDatabaseError(error).message };
    }

    return { ok: true, id: membershipId };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}

export async function removeLotMember(
  membershipId: string
): Promise<LotActionResult> {
  try {
    const supabase = createClient();
    const { error } = await supabase.rpc("remove_lot_member", {
      p_membership_id: membershipId,
    });

    if (error) {
      return { ok: false, error: mapDatabaseError(error).message };
    }

    return { ok: true, id: membershipId };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}

export async function reinstateLotMember(
  membershipId: string
): Promise<LotActionResult> {
  try {
    const supabase = createClient();
    const { error } = await supabase.rpc("reinstate_lot_member", {
      p_membership_id: membershipId,
    });

    if (error) {
      if (error.code === "PGRST202" || error.code === "42883") {
        return {
          ok: false,
          error:
            "Reinstating removed members requires the reinstate_lot_member database migration to be applied first.",
        };
      }
      return { ok: false, error: mapDatabaseError(error).message };
    }

    return { ok: true, id: membershipId };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}

export async function reviewLotVehicle(
  lotVehicleId: string,
  approve: boolean
): Promise<LotActionResult> {
  try {
    const supabase = createClient();
    const { error } = await supabase.rpc("review_lot_vehicle", {
      p_lot_vehicle_id: lotVehicleId,
      p_approve: approve,
    });

    if (error) {
      return { ok: false, error: mapDatabaseError(error).message };
    }

    return { ok: true, id: lotVehicleId };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}
