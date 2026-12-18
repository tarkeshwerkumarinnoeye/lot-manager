import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { NotificationList } from "@/components/notifications/notification-list";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getUserNotifications } from "@/services/notification.service";
import type { NotificationListItem } from "@/types/app.types";

export const metadata: Metadata = {
  title: "Notifications",
};

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(ROUTES.login);
  }

  let notifications: NotificationListItem[] = [];
  let loadError: string | null = null;

  try {
    notifications = await getUserNotifications(supabase, user.id);
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Availability alerts and updates relevant to your vehicles and lots."
      />

      {loadError ? (
        <ErrorState
          title="Could not load notifications"
          message={loadError}
        />
      ) : (
        <NotificationList notifications={notifications} />
      )}
    </div>
  );
}
