
BEGIN;

-- 1. Check whether a vehicle belongs to the current user.
CREATE OR REPLACE FUNCTION public.is_vehicle_owner(
    p_vehicle_id uuid
)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.vehicles v
        WHERE v.id = p_vehicle_id
          AND v.owner_id = auth.uid()
    );
$$;

-- 2. Check whether the current user manages
-- an active lot containing this approved vehicle.
CREATE OR REPLACE FUNCTION public.is_vehicle_in_managed_lot(
    p_vehicle_id uuid
)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.lot_vehicles lv
        JOIN public.lot_memberships lm
          ON lm.lot_id = lv.lot_id
        WHERE lv.vehicle_id = p_vehicle_id
          AND lv.status = 'APPROVED'::public.lot_vehicle_status
          AND lm.user_id = auth.uid()
          AND lm.role = 'MANAGER'::public.lot_member_role
          AND lm.status = 'ACTIVE'::public.membership_status
    );
$$;

-- 3. Restrict helper function execution.
REVOKE ALL ON FUNCTION public.is_vehicle_owner(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_vehicle_in_managed_lot(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_vehicle_owner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_vehicle_in_managed_lot(uuid) TO authenticated;

-- 4. Replace recursive lot_vehicles SELECT policy.
DROP POLICY IF EXISTS lot_vehicles_read_related
ON public.lot_vehicles;

CREATE POLICY lot_vehicles_read_related
ON public.lot_vehicles
FOR SELECT
TO authenticated
USING (
    submitted_by = (SELECT auth.uid())
    OR public.is_lot_manager(lot_id)
    OR public.is_vehicle_owner(vehicle_id)
);

-- 5. Replace recursive lot_vehicles INSERT policy.
DROP POLICY IF EXISTS lot_vehicles_submit_owner
ON public.lot_vehicles;

CREATE POLICY lot_vehicles_submit_owner
ON public.lot_vehicles
FOR INSERT
TO authenticated
WITH CHECK (
    submitted_by = (SELECT auth.uid())
    AND status = 'PENDING'::public.lot_vehicle_status
    AND public.is_active_lot_member(lot_id)
    AND public.is_vehicle_owner(vehicle_id)
);

-- 6. Replace recursive vehicles SELECT policy.
DROP POLICY IF EXISTS vehicles_read_owner_or_manager
ON public.vehicles;

CREATE POLICY vehicles_read_owner_or_manager
ON public.vehicles
FOR SELECT
TO authenticated
USING (
    owner_id = (SELECT auth.uid())
    OR public.is_vehicle_in_managed_lot(id)
);

COMMIT;

