import type { SupabaseClient, User } from "@supabase/supabase-js";
import { format } from "date-fns";
import { getOwnerVehicleLotBookings } from "@/services/booking.service";
import type { Database } from "@/types/database.types";
import type {
  DashboardManagerStats,
  DashboardSummary,
  DashboardUpcomingBooking,
  UserContext,
} from "@/types/app.types";

interface RawDashboardOwnBookingRow {
  id: string;
  source_type: Database["public"]["Enums"]["booking_source_type"];
  start_date: string;
  end_date: string;
  status: Database["public"]["Enums"]["booking_status"];
  customer_name: string | null;
  notes: string | null;
  lot_id: string | null;
  lots: { name: string } | null;
  vehicle_reservations:
    | {
        vehicles: {
          registration_number: string;
        } | null;
      }[]
    | null;
}

export async function getCurrentUserContext(
  supabase: SupabaseClient<Database>,
  user: User
): Promise<UserContext> {
  const [profileRes, membershipsRes, unreadNotifRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("lot_memberships")
      .select("lot_id, role, status")
      .eq("user_id", user.id)
      .eq("status", "ACTIVE"),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .is("read_at", null),
  ]);

  const activeMemberships = membershipsRes.data ?? [];
  const managedLotIds = activeMemberships
    .filter((m) => m.role === "MANAGER")
    .map((m) => m.lot_id);

  return {
    userId: user.id,
    email: user.email ?? "",
    profile: profileRes.data ?? null,
    activeLotCount: activeMemberships.length,
    managedLotIds,
    isLotManager: managedLotIds.length > 0,
    unreadNotificationCount: unreadNotifRes.count ?? 0,
  };
}

export async function getDashboardSummary(
  supabase: SupabaseClient<Database>,
  userContext: UserContext
): Promise<DashboardSummary> {
  const todayIso = format(new Date(), "yyyy-MM-dd");
  const { userId, managedLotIds } = userContext;

  const [
    vehiclesRes,
    ownPendingVehicleSubmissionsRes,
    ownUpcomingBookingsRes,
    ownActiveBlocksRes,
    recentNotificationsRes,
    pendingOwnerMembershipsRes,
  ] = await Promise.all([
    supabase
      .from("vehicles")
      .select("id, is_active")
      .eq("owner_id", userId),
    supabase
      .from("lot_vehicles")
      .select("id", { count: "exact", head: true })
      .eq("submitted_by", userId)
      .eq("status", "PENDING"),
    supabase
      .from("bookings")
      .select(
        "id, source_type, start_date, end_date, status, customer_name, notes, lot_id, lots(name), vehicle_reservations(vehicles(registration_number))"
      )
      .eq("created_by", userId)
      .eq("status", "ACTIVE")
      .gte("end_date", todayIso)
      .order("start_date", { ascending: true }),
    supabase
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("created_by", userId)
      .eq("source_type", "OWNER_BLOCK")
      .eq("status", "ACTIVE")
      .gte("end_date", todayIso),
    supabase
      .from("notifications")
      .select("id, title, body, notification_type, read_at, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("lot_memberships")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("status", "PENDING"),
  ]);

  const ownedVehicles = vehiclesRes.data ?? [];
  const activeVehicles = ownedVehicles.filter((v) => v.is_active).length;

  const ownUpcomingRows = (ownUpcomingBookingsRes.data ??
    []) as unknown as RawDashboardOwnBookingRow[];
  const ownBookingIds = new Set(ownUpcomingRows.map((b) => b.id));

  const ownUpcomingItems: DashboardUpcomingBooking[] = ownUpcomingRows.map(
    (b) => ({
      id: b.id,
      source_type: b.source_type,
      start_date: b.start_date,
      end_date: b.end_date,
      status: b.status,
      customer_name: b.customer_name,
      notes: b.notes,
      lot_id: b.lot_id,
      lot_name: b.lots?.name ?? null,
      is_creator: true,
      vehicle_labels: (b.vehicle_reservations ?? [])
        .map((r) => r.vehicles?.registration_number)
        .filter((reg): reg is string => Boolean(reg)),
    })
  );

  const ownerVehicleLotBookings = await getOwnerVehicleLotBookings(
    supabase,
    userId,
    ownBookingIds
  );

  const upcomingOwnerLotItems: DashboardUpcomingBooking[] =
    ownerVehicleLotBookings
      .filter((b) => b.status === "ACTIVE" && b.end_date >= todayIso)
      .map((b) => ({
        id: b.id,
        source_type: b.source_type,
        start_date: b.start_date,
        end_date: b.end_date,
        status: b.status,
        customer_name: null,
        notes: null,
        lot_id: b.lot_id,
        lot_name: b.lot_name,
        is_creator: false,
        vehicle_labels: b.vehicles
          .map((v) => v.registration_number)
          .filter((reg): reg is string => Boolean(reg)),
      }));

  const ownUpcomingNonBlockCount = ownUpcomingItems.filter(
    (b) => b.source_type !== "OWNER_BLOCK"
  ).length;

  const combinedUpcomingBookings = [
    ...ownUpcomingItems,
    ...upcomingOwnerLotItems,
  ]
    .sort((a, b) => a.start_date.localeCompare(b.start_date))
    .slice(0, 5);

  let managerStats: DashboardManagerStats | null = null;

  if (managedLotIds.length > 0) {
    const [
      activeMembersRes,
      pendingMembershipsRes,
      pendingLotVehiclesRes,
      upcomingLotBookingsRes,
    ] = await Promise.all([
      supabase
        .from("lot_memberships")
        .select("id", { count: "exact", head: true })
        .in("lot_id", managedLotIds)
        .eq("status", "ACTIVE"),
      supabase
        .from("lot_memberships")
        .select("id", { count: "exact", head: true })
        .in("lot_id", managedLotIds)
        .eq("status", "PENDING"),
      supabase
        .from("lot_vehicles")
        .select("id", { count: "exact", head: true })
        .in("lot_id", managedLotIds)
        .eq("status", "PENDING"),
      supabase
        .from("bookings")
        .select("id", { count: "exact", head: true })
        .eq("created_by", userId)
        .eq("source_type", "LOT")
        .eq("status", "ACTIVE")
        .in("lot_id", managedLotIds)
        .gte("end_date", todayIso),
    ]);

    managerStats = {
      totalManagedLots: managedLotIds.length,
      activeLotMembers: activeMembersRes.count ?? 0,
      pendingMembershipRequests: pendingMembershipsRes.count ?? 0,
      pendingVehicleApprovals: pendingLotVehiclesRes.count ?? 0,
      upcomingLotBookings: upcomingLotBookingsRes.count ?? 0,
    };
  }

  return {
    ownerStats: {
      totalVehicles: ownedVehicles.length,
      activeVehicles,
      pendingVehicleApprovals: ownPendingVehicleSubmissionsRes.count ?? 0,
      upcomingBookings: ownUpcomingNonBlockCount + upcomingOwnerLotItems.length,
      activeOwnerBlocks: ownActiveBlocksRes.count ?? 0,
    },
    managerStats,
    upcomingBookings: combinedUpcomingBookings,
    recentNotifications: recentNotificationsRes.data ?? [],
    pendingOwnerMembershipRequests: pendingOwnerMembershipsRes.count ?? 0,
  };
}
