import type { SupabaseClient } from "@supabase/supabase-js";
import type { NotificationListItem } from "@/types/app.types";
import type { Database } from "@/types/database.types";

interface RawNotificationRow {
  id: string;
  lot_id: string | null;
  booking_id: string | null;
  notification_type: string;
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
  lots: { name: string } | null;
}

/**
 * Fetches notifications belonging to the authenticated user under RLS (`notifications_read_self`).
 * Note: Mark-as-read UPDATE mutations are intentionally not implemented yet per specification
 * Section 6.15 / Section 12 until column-level UPDATE(read_at) permissions are confirmed on the DB.
 */
export async function getUserNotifications(
  supabase: SupabaseClient<Database>,
  userId: string,
  lotIdFilter?: string
): Promise<NotificationListItem[]> {
  let query = supabase
    .from("notifications")
    .select(
      "id, lot_id, booking_id, notification_type, title, body, read_at, created_at, lots(name)"
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (lotIdFilter) {
    query = query.eq("lot_id", lotIdFilter);
  }

  const { data, error } = await query;
  if (error) {
    throw error;
  }

  const rows = (data ?? []) as unknown as RawNotificationRow[];
  return rows.map((row) => ({
    id: row.id,
    lot_id: row.lot_id,
    lot_name: row.lots?.name ?? null,
    booking_id: row.booking_id,
    notification_type: row.notification_type,
    title: row.title,
    body: row.body,
    read_at: row.read_at,
    created_at: row.created_at,
  }));
}
