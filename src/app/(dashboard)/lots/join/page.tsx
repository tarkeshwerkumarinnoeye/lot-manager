import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { JoinLotForm } from "@/components/lots/join-lot-form";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getUserMembershipHistory } from "@/services/lot.service";
import type { UserMembershipRequestItem } from "@/types/app.types";

export const metadata: Metadata = {
  title: "Join Lot",
};

export const dynamic = "force-dynamic";

export default async function JoinLotPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(ROUTES.login);
  }

  let history: UserMembershipRequestItem[] = [];
  let loadError: string | null = null;

  try {
    history = await getUserMembershipHistory(supabase, user.id);
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Join a Lot"
        description="Request membership in a vehicle lot using the Lot ID provided by its manager."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={ROUTES.lots}>
              <ArrowLeft className="h-4 w-4" />
              Back to My Lots
            </Link>
          </Button>
        }
      />

      {loadError ? (
        <ErrorState
          title="Could not load membership history"
          message={loadError}
        />
      ) : (
        <JoinLotForm existingMemberships={history} />
      )}
    </div>
  );
}
