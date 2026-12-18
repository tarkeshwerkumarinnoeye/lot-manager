BEGIN;

-- Remove excessive privileges from application roles.
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public
FROM PUBLIC, anon, authenticated;

-- Authenticated users can read rows only where RLS permits.
GRANT SELECT ON
    public.bookings,
    public.lot_memberships,
    public.lot_settings,
    public.lot_vehicles,
    public.lots,
    public.member_permissions,
    public.notifications,
    public.profiles,
    public.vehicle_reservations,
    public.vehicles
TO authenticated;

-- Direct updates allowed by the existing RLS policies.
GRANT UPDATE ON
    public.lots,
    public.lot_settings,
    public.member_permissions,
    public.notifications,
    public.profiles,
    public.vehicles
TO authenticated;

-- Direct inserts: vehicle registration only.
GRANT INSERT ON public.vehicles TO authenticated;

-- Direct deletes: vehicle and member-permission management.
GRANT DELETE ON
    public.vehicles,
    public.member_permissions
TO authenticated;

COMMIT;
