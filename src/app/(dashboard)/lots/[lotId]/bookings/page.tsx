import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Info, Plus } from "lucide-react";
import { BookingList } from "@/components/bookings/booking-list";
import { ErrorState } from "@/components/common/error-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getUserBookings } from "@/services/booking.service";
import { getLotShellData } from "@/services/lot.service";
import type { BookingListItem } from "@/types/app.types";

export const metadata: Metadata = {
  title: "Lot Bookings",
};

export const dynamic = "force-dynamic";

interface LotBookingsPageProps {
  params: Promise<{ lotId: string }>;
}

export default async function LotBookingsPage({
  params,
}: LotBookingsPageProps) {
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

  let bookings: BookingListItem[] = [];
  let loadError: string | null = null;

  try {
    bookings = await getUserBookings(supabase, user.id, shell.lot.id);
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Lot Bookings
          </h2>
          <p className="text-sm text-muted-foreground">
            {shell.isManager
              ? "Lot bookings you created for this lot. Availability across all bookings is checked automatically."
              : "Customer booking details remain private to the booking creator."}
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

      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          {shell.isManager
            ? "Showing bookings created by you and any lot bookings on your own vehicles. Bookings created by other managers still block vehicle availability globally."
            : "Showing lot bookings made on your vehicles in this lot. Customer details remain private to the manager who created the booking."}
        </AlertDescription>
      </Alert>

      {loadError ? (
        <ErrorState title="Could not load lot bookings" message={loadError} />
      ) : (
        <BookingList
          bookings={bookings}
          currentUserId={user.id}
          hideSourceFilters
          emptyActionHref={
            shell.isManager ? ROUTES.lotBookingNew(shell.lot.id) : undefined
          }
          emptyActionLabel={
            shell.isManager ? "Create Lot Booking" : undefined
          }
        />
      )}
    </div>
  );
}
