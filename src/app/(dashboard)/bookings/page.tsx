import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Info, Plus } from "lucide-react";
import { BookingList } from "@/components/bookings/booking-list";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getUserBookings } from "@/services/booking.service";
import type { BookingListItem } from "@/types/app.types";

export const metadata: Metadata = {
  title: "Bookings",
};

export const dynamic = "force-dynamic";

export default async function BookingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(ROUTES.login);
  }

  let bookings: BookingListItem[] = [];
  let loadError: string | null = null;

  try {
    bookings = await getUserBookings(supabase, user.id);
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bookings"
        description="View and manage lot bookings, independent bookings, and owner blocks you created."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
              <Link href={ROUTES.lots}>Book from a Lot</Link>
            </Button>
            <Button asChild>
              <Link href={ROUTES.bookingNew}>
                <Plus className="h-4 w-4" />
                Independent Booking
              </Link>
            </Button>
          </div>
        }
      />

      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          To protect customer privacy, this page displays only bookings and
          owner blocks created by your account. Global availability across all
          bookings is enforced automatically on every reservation.
        </AlertDescription>
      </Alert>

      {loadError ? (
        <ErrorState title="Could not load bookings" message={loadError} />
      ) : (
        <BookingList
          bookings={bookings}
          currentUserId={user.id}
          emptyActionHref={ROUTES.bookingNew}
          emptyActionLabel="Create Independent Booking"
        />
      )}
    </div>
  );
}
