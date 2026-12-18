import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ErrorState } from "@/components/common/error-state";
import { LotVehiclesPanel } from "@/components/lots/lot-vehicles-panel";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getLotShellData, getLotVehiclesData } from "@/services/lot.service";
import type {
  LotVehicleItem,
  SubmittableVehicleOption,
} from "@/types/app.types";

export const metadata: Metadata = {
  title: "Lot Vehicles",
};

export const dynamic = "force-dynamic";

interface LotVehiclesPageProps {
  params: Promise<{ lotId: string }>;
}

export default async function LotVehiclesPage({
  params,
}: LotVehiclesPageProps) {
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

  let lotVehicles: LotVehicleItem[] = [];
  let ownActiveVehicles: SubmittableVehicleOption[] = [];
  let loadError: string | null = null;

  try {
    const data = await getLotVehiclesData(supabase, shell.lot.id, user.id);
    lotVehicles = data.lotVehicles;
    ownActiveVehicles = data.ownActiveVehicles;
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  if (loadError) {
    return (
      <ErrorState
        title="Could not load lot vehicles"
        message={loadError}
      />
    );
  }

  return (
    <LotVehiclesPanel
      lotId={shell.lot.id}
      isManager={shell.isManager}
      lotVehicles={lotVehicles}
      ownActiveVehicles={ownActiveVehicles}
    />
  );
}
