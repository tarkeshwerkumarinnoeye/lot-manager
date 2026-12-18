import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { CreateLotForm } from "@/components/lots/create-lot-form";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Create Lot",
};

export const dynamic = "force-dynamic";

export default async function NewLotPage() {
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
        title="Create Lot"
        description="Start a new vehicle lot and manage member owners and vehicle approvals."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={ROUTES.lots}>
              <ArrowLeft className="h-4 w-4" />
              Back to My Lots
            </Link>
          </Button>
        }
      />

      <CreateLotForm />
    </div>
  );
}
