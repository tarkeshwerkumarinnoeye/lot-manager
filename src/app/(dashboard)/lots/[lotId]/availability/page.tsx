import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from "date-fns";
import { Plus, ShieldCheck } from "lucide-react";
import { AvailabilityCalendar } from "@/components/calendar/availability-calendar";
import { ErrorState } from "@/components/common/error-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import {
  getCalendarContext,
  getLotVisibilityInfo,
  loadCalendarEvents,
} from "@/services/availability.service";
import { getLotShellData } from "@/services/lot.service";
import type {
  CalendarContextData,
  CalendarEventItem,
  LotVisibilityInfo,
} from "@/types/app.types";

export const metadata: Metadata = {
  title: "Lot Availability",
};

export const dynamic = "force-dynamic";

interface LotAvailabilityPageProps {
  params: Promise<{ lotId: string }>;
}

export default async function LotAvailabilityPage({
  params,
}: LotAvailabilityPageProps) {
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

  const now = new Date();
  const initialDateIso = format(now, "yyyy-MM-dd");
  const windowStartIso = format(
    startOfWeek(startOfMonth(now), { weekStartsOn: 1 }),
    "yyyy-MM-dd"
  );
  const windowEndIso = format(
    endOfWeek(endOfMonth(now), { weekStartsOn: 1 }),
    "yyyy-MM-dd"
  );

  let context: CalendarContextData | null = null;
  let initialEvents: CalendarEventItem[] = [];
  let visibility: LotVisibilityInfo | null = null;
  let loadError: string | null = null;

  try {
    const [ctx, vis] = await Promise.all([
      getCalendarContext(supabase, user.id),
      getLotVisibilityInfo(supabase, shell.lot.id, user.id, shell.isManager),
    ]);
    context = ctx;
    visibility = vis;

    initialEvents = await loadCalendarEvents({
      supabase,
      userId: user.id,
      startDate: windowStartIso,
      endDate: windowEndIso,
      lotId: shell.lot.id,
      activeLots: ctx.activeLots,
      vehicles: ctx.vehicles,
      lotVehicleIds: ctx.lotVehicleIds,
    });
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Lot Availability
          </h2>
          <p className="text-sm text-muted-foreground">
            Real-time reservation schedule for approved vehicles in{" "}
            {shell.lot.name}.
          </p>
        </div>

        {shell.isManager ? (
          <Button asChild size="sm">
            <Link href={ROUTES.lotBookingNew(shell.lot.id)}>
              <Plus className="h-4 w-4" />
              Create Lot Booking
            </Link>
          </Button>
        ) : null}
      </div>

      {visibility ? (
        <Alert>
          <ShieldCheck className="h-4 w-4" />
          <AlertDescription>
            {visibility.isManager
              ? "As an active lot manager, you can view availability for all approved vehicles in this lot. Customer details remain visible only to each booking creator."
              : visibility.effectiveCanViewOtherAvailability
                ? "Lot permissions allow you to view availability for other approved vehicles in this lot (without customer or private owner details)."
                : "Under current lot visibility settings, you see availability for your own approved vehicles in this lot."}
          </AlertDescription>
        </Alert>
      ) : null}

      {loadError || !context ? (
        <ErrorState
          title="Could not load lot availability"
          message={loadError ?? "Unable to retrieve lot availability."}
        />
      ) : (
        <AvailabilityCalendar
          userId={user.id}
          context={context}
          initialEvents={initialEvents}
          initialDateIso={initialDateIso}
          lockedLotId={shell.lot.id}
        />
      )}
    </div>
  );
}
