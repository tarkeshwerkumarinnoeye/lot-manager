CREATE OR REPLACE FUNCTION public.get_vehicle_availability(
    p_lot_id uuid,
    p_start_date date,
    p_end_date date
)
RETURNS TABLE (
    vehicle_id uuid,
    booking_start date,
    booking_end_inclusive date,
    reservation_status public.booking_status
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF p_end_date < p_start_date THEN
        RAISE EXCEPTION 'Invalid date range';
    END IF;

    IF NOT public.is_active_lot_member(p_lot_id) THEN
        RAISE EXCEPTION 'You are not an active member of this lot'
            USING errcode = '42501';
    END IF;

    RETURN QUERY
    SELECT
        vr.vehicle_id,
        lower(vr.booking_period),
        upper(vr.booking_period) - 1,
        vr.status
    FROM public.vehicle_reservations vr
    JOIN public.lot_vehicles lv
      ON lv.vehicle_id = vr.vehicle_id
     AND lv.lot_id = p_lot_id
     AND lv.status = 'APPROVED'
    WHERE vr.status = 'ACTIVE'
      AND vr.booking_period &&
          daterange(p_start_date, p_end_date + 1, '[)')
      AND (
          public.is_lot_manager(p_lot_id)
          OR EXISTS (
              SELECT 1
              FROM public.vehicles v
              WHERE v.id = vr.vehicle_id
                AND v.owner_id = auth.uid()
          )
          OR COALESCE(
              (
                  SELECT mp.can_view_other_vehicle_availability
                  FROM public.member_permissions mp
                  WHERE mp.lot_id = p_lot_id
                    AND mp.user_id = auth.uid()
              ),
              (
                  SELECT ls.owners_can_view_other_vehicle_availability
                  FROM public.lot_settings ls
                  WHERE ls.lot_id = p_lot_id
              ),
              false
          )
      );
END;
$$;
