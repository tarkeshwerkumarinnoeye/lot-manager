import * as React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { CopyLotIdButton } from "@/components/lots/copy-lot-id-button";
import { LotTabs } from "@/components/lots/lot-tabs";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { getLotShellData } from "@/services/lot.service";

export const dynamic = "force-dynamic";

interface LotDetailLayoutProps {
  children: React.ReactNode;
  params: Promise<{ lotId: string }>;
}

export default async function LotDetailLayout({
  children,
  params,
}: LotDetailLayoutProps) {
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

  return (
    <div className="space-y-6">
      <div className="flex items-center">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 text-muted-foreground"
        >
          <Link href={ROUTES.lots}>
            <ArrowLeft className="h-4 w-4" />
            Back to My Lots
          </Link>
        </Button>
      </div>

      <PageHeader
        title={shell.lot.name}
        description={
          shell.isManager
            ? "You are an active manager of this lot. Share the Lot ID with owners so they can request membership."
            : "You are an active vehicle owner in this lot."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={shell.membership.role} />
            <StatusBadge status={shell.membership.status} />
            {shell.isManager ? <CopyLotIdButton lotId={shell.lot.id} /> : null}
          </div>
        }
      />

      <LotTabs lotId={shell.lot.id} isManager={shell.isManager} />

      <div>{children}</div>
    </div>
  );
}
