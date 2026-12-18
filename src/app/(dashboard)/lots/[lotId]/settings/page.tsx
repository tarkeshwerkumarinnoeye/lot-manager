import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { LotSettingsPanel } from "@/components/lots/lot-settings-panel";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getLotShellData } from "@/services/lot.service";
import { getLotSettingsData } from "@/services/settings.service";
import type { LotSettingsData } from "@/types/app.types";

export const metadata: Metadata = {
  title: "Lot Settings",
};

export const dynamic = "force-dynamic";

interface LotSettingsPageProps {
  params: Promise<{ lotId: string }>;
}

export default async function LotSettingsPage({
  params,
}: LotSettingsPageProps) {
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
      <Alert variant="destructive">
        <ShieldAlert className="h-4 w-4" />
        <AlertTitle>Manager permission required</AlertTitle>
        <AlertDescription className="space-y-3">
          <p>
            Only active managers of this lot can view and update lot settings or
            individual member visibility overrides.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href={ROUTES.lotDetail(shell.lot.id)}>Back to Overview</Link>
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  let data: LotSettingsData | null = null;
  let loadError: string | null = null;

  try {
    data = await getLotSettingsData(supabase, shell.lot.id);
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  if (loadError || !data) {
    return (
      <ErrorState
        title="Could not load lot settings"
        message={loadError ?? "Unable to retrieve lot settings right now."}
      />
    );
  }

  return (
    <LotSettingsPanel
      lotId={shell.lot.id}
      initialLotName={shell.lot.name}
      initialSettings={data.settings}
      memberOverrides={data.memberOverrides}
    />
  );
}
