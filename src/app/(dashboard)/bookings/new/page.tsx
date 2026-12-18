import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { IndependentBookingForm } from "@/components/bookings/independent-booking-form";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getOwnActiveVehiclesForBooking } from "@/services/booking.service";
import type { SubmittableVehicleOption } from "@/types/app.types";

export const metadata: Metadata = {
  title: "New Independent Booking",
};

export const dynamic = "force-dynamic";

interface NewIndependentBookingPageProps {
  searchParams: Promise<{ vehicleId?: string }>;
}

export default async function NewIndependentBookingPage({
  searchParams,
}: NewIndependentBookingPageProps) {
  const { vehicleId } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(ROUTES.login);
  }

  let vehicles: SubmittableVehicleOption[] = [];
  let loadError: string | null = null;

  try {
    vehicles = await getOwnActiveVehiclesForBooking(supabase, user.id);
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="New Independent Booking"
        description="Reserve one of your own active vehicles independently of any lot."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={ROUTES.bookings}>
              <ArrowLeft className="h-4 w-4" />
              Back to Bookings
            </Link>
          </Button>
        }
      />

      {loadError ? (
        <ErrorState title="Could not load your vehicles" message={loadError} />
      ) : (
        <IndependentBookingForm
          vehicles={vehicles}
          defaultVehicleId={vehicleId}
        />
      )}
    </div>
  );
}
