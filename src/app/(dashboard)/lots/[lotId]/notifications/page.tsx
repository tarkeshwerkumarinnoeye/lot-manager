import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ErrorState } from "@/components/common/error-state";
import { NotificationList } from "@/components/notifications/notification-list";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getLotShellData } from "@/services/lot.service";
import { getUserNotifications } from "@/services/notification.service";
import type { NotificationListItem } from "@/types/app.types";

export const metadata: Metadata = {
  title: "Lot Notifications",
};

export const dynamic = "force-dynamic";

interface LotNotificationsPageProps {
  params: Promise<{ lotId: string }>;
}

export default async function LotNotificationsPage({
  params,
}: LotNotificationsPageProps) {
  const { lotId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(ROUTES.login);
  }

  const shell = await getLotShellData(supabase, user.id, lotId);
  if (!shell) {
    notFound();
  }

  let notifications: NotificationListItem[] = [];
  let loadError: string | null = null;

  try {
    notifications = await getUserNotifications(supabase, user.id, shell.lot.id);
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          Lot Notifications
        </h2>
        <p className="text-sm text-muted-foreground">
          Availability alerts delivered to your account for {shell.lot.name}.
        </p>
      </div>

      {loadError ? (
        <ErrorState
          title="Could not load lot notifications"
          message={loadError}
        />
      ) : (
        <NotificationList notifications={notifications} hideLotLink />
      )}
    </div>
  );
}
