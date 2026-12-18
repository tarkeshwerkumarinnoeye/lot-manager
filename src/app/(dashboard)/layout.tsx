import * as React from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ROUTES } from "@/lib/constants/routes";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/services/dashboard.service";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  if (!getSupabasePublicConfig()) {
    redirect(ROUTES.login);
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(ROUTES.login);
  }

  const userContext = await getCurrentUserContext(supabase, user);

  return <DashboardShell userContext={userContext}>{children}</DashboardShell>;
}
