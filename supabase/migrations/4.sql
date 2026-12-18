BEGIN;

-- Restrict vehicle helper functions
REVOKE ALL ON FUNCTION public.is_vehicle_owner(uuid)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.is_vehicle_in_managed_lot(uuid)
FROM PUBLIC, anon, authenticated;

-- Allow authenticated users to use these helpers in RLS policies
GRANT EXECUTE ON FUNCTION public.is_vehicle_owner(uuid)
TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_vehicle_in_managed_lot(uuid)
TO authenticated;

-- Restrict migration helper
REVOKE ALL ON FUNCTION public.rls_auto_enable()
FROM PUBLIC, anon, authenticated;

COMMIT;
