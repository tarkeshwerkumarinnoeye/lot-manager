import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { VehicleForm } from "@/components/vehicles/vehicle-form";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Add Vehicle",
};

export const dynamic = "force-dynamic";

export default async function NewVehiclePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(ROUTES.login);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add Vehicle"
        description="Register a vehicle under your owner account."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={ROUTES.vehicles}>
              <ArrowLeft className="h-4 w-4" />
              Back to My Vehicles
            </Link>
          </Button>
        }
      />

      <VehicleForm mode="create" />
    </div>
  );
}
