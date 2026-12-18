-- Privacy-safe read-only RPC allowing a vehicle owner to see lot bookings
-- made on their own vehicles (including which lot booked them), without
-- exposing customer_name, customer_phone, or private booking notes.

CREATE OR REPLACE FUNCTION public.get_owner_vehicle_lot_bookings()
RETURNS TABLE (
    booking_id uuid,
    vehicle_id uuid,
    registration_number text,
    vehicle_type text,
    make text,
    model text,
    lot_id uuid,
    lot_name text,
    start_date date,
    end_date date,
    status public.booking_status,
    created_at timestamptz,
    cancelled_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '28000';
    END IF;

    RETURN QUERY
    SELECT
        b.id,
        v.id,
        v.registration_number,
        v.vehicle_type,
        v.make,
        v.model,
        b.lot_id,
        l.name,
        b.start_date,
        b.end_date,
        b.status,
        b.created_at,
        b.cancelled_at
    FROM public.vehicle_reservations vr
    JOIN public.vehicles v
      ON v.id = vr.vehicle_id
     AND v.owner_id = auth.uid()
    JOIN public.bookings b
      ON b.id = vr.booking_id
     AND b.source_type = 'LOT'::public.booking_source_type
     AND b.created_by <> auth.uid()
    LEFT JOIN public.lots l
      ON l.id = b.lot_id
    ORDER BY b.start_date DESC, b.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_owner_vehicle_lot_bookings()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_owner_vehicle_lot_bookings()
TO authenticated;
