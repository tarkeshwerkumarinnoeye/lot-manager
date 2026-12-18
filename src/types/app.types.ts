import type { Enums, Tables } from "@/types/database.types";

export type Profile = Tables<"profiles">;
export type Lot = Tables<"lots">;
export type LotMembership = Tables<"lot_memberships">;
export type LotSettings = Tables<"lot_settings">;
export type Vehicle = Tables<"vehicles">;
export type LotVehicle = Tables<"lot_vehicles">;
export type MemberPermission = Tables<"member_permissions">;
export type Booking = Tables<"bookings">;
export type VehicleReservation = Tables<"vehicle_reservations">;
export type Notification = Tables<"notifications">;

export type LotMemberRole = Enums<"lot_member_role">;
export type MembershipStatus = Enums<"membership_status">;
export type LotVehicleStatus = Enums<"lot_vehicle_status">;
export type BookingSourceType = Enums<"booking_source_type">;
export type BookingStatus = Enums<"booking_status">;

export interface UserContext {
  userId: string;
  email: string;
  profile: Profile | null;
  activeLotCount: number;
  managedLotIds: string[];
  isLotManager: boolean;
  unreadNotificationCount: number;
}

export interface DashboardOwnerStats {
  totalVehicles: number;
  activeVehicles: number;
  pendingVehicleApprovals: number;
  upcomingBookings: number;
  activeOwnerBlocks: number;
}

export interface DashboardManagerStats {
  totalManagedLots: number;
  activeLotMembers: number;
  pendingMembershipRequests: number;
  pendingVehicleApprovals: number;
  upcomingLotBookings: number;
}

export interface DashboardUpcomingBooking {
  id: string;
  source_type: BookingSourceType;
  start_date: string;
  end_date: string;
  status: BookingStatus;
  customer_name: string | null;
  notes: string | null;
  lot_id: string | null;
  lot_name: string | null;
  is_creator: boolean;
  vehicle_labels: string[];
}

export interface DashboardNotificationItem {
  id: string;
  title: string;
  body: string;
  notification_type: string;
  read_at: string | null;
  created_at: string;
}

export interface DashboardSummary {
  ownerStats: DashboardOwnerStats;
  managerStats: DashboardManagerStats | null;
  upcomingBookings: DashboardUpcomingBooking[];
  recentNotifications: DashboardNotificationItem[];
  pendingOwnerMembershipRequests: number;
}

export interface VehicleLotAssociation {
  id: string;
  lot_id: string;
  lot_name: string;
  status: LotVehicleStatus;
  submitted_at: string;
  reviewed_at: string | null;
}

export interface VehicleWithLots extends Vehicle {
  lot_associations: VehicleLotAssociation[];
}

export interface ActiveLotOption {
  id: string;
  name: string;
  role: LotMemberRole;
}

export interface VehicleReservationSummary {
  id: string;
  booking_id: string;
  start_date: string;
  end_date_inclusive: string;
  status: BookingStatus;
  created_at: string;
}

export interface VehicleDetailData {
  vehicle: VehicleWithLots;
  activeLots: ActiveLotOption[];
  reservations: VehicleReservationSummary[];
}

export interface UserActiveLotItem {
  membership_id: string;
  lot_id: string;
  lot_name: string;
  role: LotMemberRole;
  status: MembershipStatus;
  approved_vehicle_count: number;
  active_member_count: number | null;
  pending_requests_count: number;
  created_at: string;
}

export interface UserMembershipRequestItem {
  id: string;
  lot_id: string;
  lot_name: string | null;
  role: LotMemberRole;
  status: MembershipStatus;
  requested_at: string;
  reviewed_at: string | null;
}

export interface UserLotsOverviewData {
  activeLots: UserActiveLotItem[];
  otherRequests: UserMembershipRequestItem[];
}

export interface LotShellData {
  lot: Lot;
  membership: {
    id: string;
    role: LotMemberRole;
    status: MembershipStatus;
  };
  isManager: boolean;
}

export interface LotOverviewStats {
  activeMemberCount: number | null;
  approvedVehicleCount: number;
  pendingMembershipCount: number;
  pendingVehicleCount: number;
  upcomingBookingCount: number;
}

export interface LotVehicleItem {
  id: string;
  lot_id: string;
  vehicle_id: string;
  status: LotVehicleStatus;
  submitted_by: string;
  submitted_at: string;
  reviewed_at: string | null;
  is_own_vehicle: boolean;
  owner_profile: {
    full_name: string | null;
    phone: string | null;
  } | null;
  vehicle: {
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

export interface SubmittableVehicleOption {
  id: string;
  registration_number: string;
  vehicle_type: string;
  make: string | null;
  model: string | null;
}

export interface LotMemberItem {
  id: string;
  lot_id: string;
  user_id: string;
  role: LotMemberRole;
  status: MembershipStatus;
  requested_at: string;
  reviewed_at: string | null;
  is_current_user: boolean;
  profile: {
    full_name: string | null;
    phone: string | null;
  } | null;
}

export interface BookingVehicleSummary {
  vehicle_id: string;
  registration_number: string | null;
  vehicle_type: string | null;
  make: string | null;
  model: string | null;
}

export interface BookingListItem {
  id: string;
  source_type: BookingSourceType;
  lot_id: string | null;
  lot_name: string | null;
  created_by: string | null;
  start_date: string;
  end_date: string;
  status: BookingStatus;
  customer_name: string | null;
  customer_phone: string | null;
  notes: string | null;
  created_at: string;
  cancelled_at: string | null;
  vehicles: BookingVehicleSummary[];
}

export interface SelectableLotVehicle {
  id: string;
  registration_number: string;
  vehicle_type: string;
  make: string | null;
  model: string | null;
  color: string | null;
  seat_count: number | null;
  owner_name: string | null;
  owner_phone: string | null;
}

export interface AvailabilityConflictRow {
  vehicle_id: string;
  booking_start: string;
  booking_end_inclusive: string;
  reservation_status: BookingStatus;
}

export type CalendarEventKind =
  | "LOT_BOOKING"
  | "INDEPENDENT_BOOKING"
  | "OWNER_BLOCK"
  | "SHARED_RESERVATION"
  | "CANCELLED";

export interface CalendarVehicleOption {
  id: string;
  registration_number: string;
  vehicle_type: string;
  make: string | null;
  model: string | null;
  is_own: boolean;
  is_active: boolean;
}

export interface CalendarContextData {
  activeLots: ActiveLotOption[];
  vehicles: CalendarVehicleOption[];
  lotVehicleIds: Record<string, string[]>;
}

export interface CalendarEventItem {
  id: string;
  kind: CalendarEventKind;
  status: BookingStatus;
  start_date: string;
  end_date_inclusive: string;
  vehicle_id: string;
  vehicle_label: string;
  vehicle_type: string | null;
  lot_id: string | null;
  lot_name: string | null;
  booking_id: string | null;
  is_own_booking: boolean;
  /** Strictly populated ONLY when is_own_booking is true and not an owner block. */
  customer_name: string | null;
  customer_phone: string | null;
  notes: string | null;
}

export interface LotVisibilityInfo {
  isManager: boolean;
  lotAllowsOtherAvailability: boolean;
  memberOverrideAvailability: boolean | null;
  effectiveCanViewOtherAvailability: boolean;
}

export interface NotificationListItem {
  id: string;
  lot_id: string | null;
  lot_name: string | null;
  booking_id: string | null;
  notification_type: string;
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface MemberOverrideItem {
  membership_id: string;
  user_id: string;
  display_name: string;
  permission_id: string | null;
  can_view_other_vehicle_availability: boolean | null;
  can_view_other_owner_identity: boolean | null;
  updated_at: string | null;
}

export interface LotSettingsData {
  settings: LotSettings;
  memberOverrides: MemberOverrideItem[];
}
