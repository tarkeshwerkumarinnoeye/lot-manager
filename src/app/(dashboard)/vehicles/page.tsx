import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { VehicleList } from "@/components/vehicles/vehicle-list";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getOwnedVehicles } from "@/services/vehicle.service";
import type { ActiveLotOption, VehicleWithLots } from "@/types/app.types";

export const metadata: Metadata = {
  title: "My Vehicles",
};

export const dynamic = "force-dynamic";

export default async function VehiclesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(ROUTES.login);
  }

  let vehicles: VehicleWithLots[] = [];
  let activeLots: ActiveLotOption[] = [];
  let loadError: string | null = null;

  try {
    const result = await getOwnedVehicles(supabase, user.id);
    vehicles = result.vehicles;
    activeLots = result.activeLots;
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Vehicles"
        description="Register, edit, submit to lots, and archive vehicles owned under your account."
        actions={
          <Button asChild>
            <Link href={ROUTES.vehicleNew}>
              <Plus className="h-4 w-4" />
              Add Vehicle
            </Link>
          </Button>
        }
      />

      {loadError ? (
        <ErrorState
          title="Could not load vehicles"
          message={loadError}
        />
      ) : (
        <VehicleList vehicles={vehicles} activeLots={activeLots} />
      )}
    </div>
  );
}
