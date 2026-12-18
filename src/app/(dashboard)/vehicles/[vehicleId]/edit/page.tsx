import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Archive, ArrowLeft } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { VehicleForm } from "@/components/vehicles/vehicle-form";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getOwnedVehicleById } from "@/services/vehicle.service";
import type { VehicleDetailData } from "@/types/app.types";

export const metadata: Metadata = {
  title: "Edit Vehicle",
};

export const dynamic = "force-dynamic";

interface EditVehiclePageProps {
  params: Promise<{ vehicleId: string }>;
}

export default async function EditVehiclePage({
  params,
}: EditVehiclePageProps) {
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
          title="Edit Vehicle"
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
        title={`Edit ${vehicle.registration_number}`}
        description="Update vehicle specifications and notes."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={ROUTES.vehicleDetail(vehicle.id)}>
              <ArrowLeft className="h-4 w-4" />
              Back to Details
            </Link>
          </Button>
        }
      />

      {!vehicle.is_active ? (
        <Alert variant="warning" className="max-w-2xl">
          <Archive className="h-4 w-4" />
          <AlertTitle>Archived vehicle cannot be edited</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>
              This vehicle has been archived. Archived vehicle records are kept
              read-only to preserve historical integrity.
            </p>
            <Button asChild variant="outline" size="sm">
              <Link href={ROUTES.vehicleDetail(vehicle.id)}>
                View Vehicle Details
              </Link>
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <VehicleForm mode="edit" initialVehicle={vehicle} />
      )}
    </div>
  );
}
