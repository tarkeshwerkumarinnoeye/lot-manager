import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { LotBookingForm } from "@/components/bookings/lot-booking-form";
import { ErrorState } from "@/components/common/error-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getApprovedActiveLotVehicles } from "@/services/booking.service";
import { getLotShellData } from "@/services/lot.service";
import type { SelectableLotVehicle } from "@/types/app.types";

export const metadata: Metadata = {
  title: "Create Lot Booking",
};

export const dynamic = "force-dynamic";

interface NewLotBookingPageProps {
  params: Promise<{ lotId: string }>;
}

export default async function NewLotBookingPage({
  params,
}: NewLotBookingPageProps) {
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

  if (!shell.isManager) {
    return (
      <div className="space-y-4">
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>Manager permission required</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>
              Only active lot managers can create lot bookings. Vehicle owners
              can create independent bookings for their own vehicles from the
              Bookings page.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={ROUTES.lotBookings(shell.lot.id)}>
                  Back to Lot Bookings
                </Link>
              </Button>
              <Button asChild size="sm">
                <Link href={ROUTES.bookingNew}>
                  Create Independent Booking
                </Link>
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  let approvedVehicles: SelectableLotVehicle[] = [];
  let loadError: string | null = null;

  try {
    approvedVehicles = await getApprovedActiveLotVehicles(
      supabase,
      shell.lot.id
    );
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Create Lot Booking
          </h2>
          <p className="text-sm text-muted-foreground">
            Select dates, choose one or more available approved vehicles, and
            enter customer details.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href={ROUTES.lotBookings(shell.lot.id)}>
            <ArrowLeft className="h-4 w-4" />
            Back to Lot Bookings
          </Link>
        </Button>
      </div>

      {loadError ? (
        <ErrorState
          title="Could not load approved vehicles"
          message={loadError}
        />
      ) : (
        <LotBookingForm
          lotId={shell.lot.id}
          lotName={shell.lot.name}
          approvedVehicles={approvedVehicles}
        />
      )}
    </div>
  );
}
