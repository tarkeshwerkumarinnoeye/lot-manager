import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from "date-fns";
import { Plus } from "lucide-react";
import { AvailabilityCalendar } from "@/components/calendar/availability-calendar";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import {
  getCalendarContext,
  loadCalendarEvents,
} from "@/services/availability.service";
import type {
  CalendarContextData,
  CalendarEventItem,
} from "@/types/app.types";

export const metadata: Metadata = {
  title: "Availability Calendar",
};

export const dynamic = "force-dynamic";

interface CalendarPageProps {
  searchParams: Promise<{ lotId?: string; vehicleId?: string }>;
}

export default async function CalendarPage({ searchParams }: CalendarPageProps) {
  const { lotId, vehicleId } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(ROUTES.login);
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
  let loadError: string | null = null;

  try {
    context = await getCalendarContext(supabase, user.id);
    const validLotFilter =
      lotId && context.activeLots.some((l) => l.id === lotId) ? lotId : "ALL";

    initialEvents = await loadCalendarEvents({
      supabase,
      userId: user.id,
      startDate: windowStartIso,
      endDate: windowEndIso,
      lotId: validLotFilter,
      activeLots: context.activeLots,
      vehicles: context.vehicles,
      lotVehicleIds: context.lotVehicleIds,
    });
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Availability Calendar"
        description="Global vehicle availability across your vehicles and permitted lots. Dates shown are inclusive."
        actions={
          <Button asChild size="sm">
            <Link href={ROUTES.bookingNew}>
              <Plus className="h-4 w-4" />
              Independent Booking
            </Link>
          </Button>
        }
      />

      {loadError || !context ? (
        <ErrorState
          title="Could not load availability calendar"
          message={loadError ?? "Unable to retrieve calendar availability."}
        />
      ) : (
        <AvailabilityCalendar
          userId={user.id}
          context={context}
          initialEvents={initialEvents}
          initialDateIso={initialDateIso}
          defaultLotId={lotId}
          defaultVehicleId={vehicleId}
        />
      )}
    </div>
  );
}
