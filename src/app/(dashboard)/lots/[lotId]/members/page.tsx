import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Info, SlidersHorizontal } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { MemberTable } from "@/components/members/member-table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getLotMembersData, getLotShellData } from "@/services/lot.service";
import type { LotMemberItem } from "@/types/app.types";

export const metadata: Metadata = {
  title: "Lot Members",
};

export const dynamic = "force-dynamic";

interface LotMembersPageProps {
  params: Promise<{ lotId: string }>;
}

export default async function LotMembersPage({
  params,
}: LotMembersPageProps) {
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

  let members: LotMemberItem[] = [];
  let loadError: string | null = null;

  try {
    members = await getLotMembersData(supabase, shell.lot.id, user.id);
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  if (loadError) {
    return (
      <ErrorState
        title="Could not load lot members"
        message={loadError}
      />
    );
  }

  return (
    <div className="space-y-4">
      {shell.isManager ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Approve pending owner requests, remove active owners, or configure
            individual visibility overrides.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href={`${ROUTES.lotSettings(shell.lot.id)}#member-overrides`}>
              <SlidersHorizontal className="h-4 w-4" />
              Visibility Overrides
            </Link>
          </Button>
        </div>
      ) : (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle>Your lot membership</AlertTitle>
          <AlertDescription>
            For member privacy, only active lot managers can view and manage
            other lot members. Below is your active membership record.
          </AlertDescription>
        </Alert>
      )}

      <MemberTable members={members} isManager={shell.isManager} />
    </div>
  );
}
