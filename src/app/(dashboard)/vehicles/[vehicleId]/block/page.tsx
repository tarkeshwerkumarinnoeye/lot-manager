import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Archive, ArrowLeft } from "lucide-react";
import { OwnerBlockForm } from "@/components/bookings/owner-block-form";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getOwnedVehicleById } from "@/services/vehicle.service";
import type { VehicleDetailData } from "@/types/app.types";

export const metadata: Metadata = {
  title: "Block Vehicle Dates",
};

export const dynamic = "force-dynamic";

interface OwnerBlockPageProps {
  params: Promise<{ vehicleId: string }>;
}

export default async function OwnerBlockPage({ params }: OwnerBlockPageProps) {
  const { vehicleId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(ROUTES.login);
  }

  let data: VehicleDetailData | null = null;
  let loadError: string | null = null;

  try {
    data = await getOwnedVehicleById(supabase, user.id, vehicleId);
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Block Vehicle Dates"
          actions={
            <Button asChild variant="outline" size="sm">
              <Link href={ROUTES.vehicles}>
                <ArrowLeft className="h-4 w-4" />
                Back to My Vehicles
              </Link>
            </Button>
          }
        />
        <ErrorState title="Could not load vehicle" message={loadError} />
      </div>
    );
  }

  if (!data) {
    notFound();
  }

  const { vehicle } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Block Dates · ${vehicle.registration_number}`}
        description="Mark your vehicle unavailable for maintenance, personal use, or other non-customer periods."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={ROUTES.vehicleDetail(vehicle.id)}>
              <ArrowLeft className="h-4 w-4" />
              Back to Vehicle
            </Link>
          </Button>
        }
      />

      {!vehicle.is_active ? (
        <Alert variant="warning" className="max-w-xl">
          <Archive className="h-4 w-4" />
          <AlertTitle>Archived vehicle cannot be blocked</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>
              This vehicle is archived and is already excluded from new bookings.
            </p>
            <Button asChild variant="outline" size="sm">
              <Link href={ROUTES.vehicleDetail(vehicle.id)}>
                View Vehicle Details
              </Link>
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <OwnerBlockForm
          vehicleId={vehicle.id}
          registrationNumber={vehicle.registration_number}
        />
      )}
    </div>
  );
}
