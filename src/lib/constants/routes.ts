export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  authCallback: "/auth/callback",
  authSignOut: "/auth/signout",
  dashboard: "/dashboard",
  vehicles: "/vehicles",
  vehicleNew: "/vehicles/new",
  vehicleDetail: (vehicleId: string) => `/vehicles/${vehicleId}`,
  vehicleEdit: (vehicleId: string) => `/vehicles/${vehicleId}/edit`,
  vehicleBlock: (vehicleId: string) => `/vehicles/${vehicleId}/block`,
  lots: "/lots",
  lotNew: "/lots/new",
  lotJoin: "/lots/join",
  lotDetail: (lotId: string) => `/lots/${lotId}`,
  lotVehicles: (lotId: string) => `/lots/${lotId}/vehicles`,
  lotMembers: (lotId: string) => `/lots/${lotId}/members`,
  lotBookings: (lotId: string) => `/lots/${lotId}/bookings`,
  lotBookingNew: (lotId: string) => `/lots/${lotId}/bookings/new`,
  lotAvailability: (lotId: string) => `/lots/${lotId}/availability`,
  lotNotifications: (lotId: string) => `/lots/${lotId}/notifications`,
  lotSettings: (lotId: string) => `/lots/${lotId}/settings`,
  bookings: "/bookings",
  bookingNew: "/bookings/new",
  calendar: "/calendar",
  notifications: "/notifications",
  profile: "/profile",
} as const;

export const PROTECTED_ROUTE_PREFIXES = [
  ROUTES.dashboard,
  ROUTES.vehicles,
  ROUTES.lots,
  ROUTES.bookings,
  ROUTES.calendar,
  ROUTES.notifications,
  ROUTES.profile,
] as const;

export const AUTH_REDIRECT_ROUTES = [ROUTES.login, ROUTES.register] as const;

export interface NavigationItem {
  label: string;
  href: string;
  icon:
    | "layout-dashboard"
    | "car"
    | "building-2"
    | "calendar-check"
    | "calendar-days"
    | "bell"
    | "user";
  enabled: boolean;
  phaseLabel?: string;
  mobilePrimary?: boolean;
}

export const SIDEBAR_NAV_ITEMS: NavigationItem[] = [
  {
    label: "Dashboard",
    href: ROUTES.dashboard,
    icon: "layout-dashboard",
    enabled: true,
    mobilePrimary: true,
  },
  {
    label: "My Vehicles",
    href: ROUTES.vehicles,
    icon: "car",
    enabled: true,
    mobilePrimary: true,
  },
  {
    label: "My Lots",
    href: ROUTES.lots,
    icon: "building-2",
    enabled: true,
    mobilePrimary: true,
  },
  {
    label: "Bookings",
    href: ROUTES.bookings,
    icon: "calendar-check",
    enabled: true,
    mobilePrimary: true,
  },
  {
    label: "Calendar",
    href: ROUTES.calendar,
    icon: "calendar-days",
    enabled: true,
    mobilePrimary: true,
  },
  {
    label: "Notifications",
    href: ROUTES.notifications,
    icon: "bell",
    enabled: true,
  },
  {
    label: "Profile",
    href: ROUTES.profile,
    icon: "user",
    enabled: true,
  },
];
