CREATE OR REPLACE FUNCTION public.remove_lot_member(
    p_membership_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_membership public.lot_memberships%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '28000';
    END IF;

    SELECT *
    INTO v_membership
    FROM public.lot_memberships
    WHERE id = p_membership_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Membership not found';
    END IF;

    IF NOT public.is_lot_manager(v_membership.lot_id) THEN
        RAISE EXCEPTION 'Only the lot manager can remove members'
            USING ERRCODE = '42501';
    END IF;

    IF v_membership.user_id = auth.uid() THEN
        RAISE EXCEPTION 'Manager cannot remove themselves';
    END IF;

    IF v_membership.role <> 'OWNER'::public.lot_member_role
       OR v_membership.status <> 'ACTIVE'::public.membership_status THEN
        RAISE EXCEPTION 'Only active owner memberships can be removed';
    END IF;

    UPDATE public.lot_memberships
    SET status = 'REMOVED'::public.membership_status,
        reviewed_at = now(),
        reviewed_by = auth.uid()
    WHERE id = p_membership_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.remove_lot_member(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.remove_lot_member(uuid)
TO authenticated;
