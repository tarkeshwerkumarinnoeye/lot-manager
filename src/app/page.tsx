import { redirect } from "next/navigation";
import { ROUTES } from "@/lib/constants/routes";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  if (!getSupabasePublicConfig()) {
    redirect(ROUTES.login);
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect(ROUTES.dashboard);
  }

  redirect(ROUTES.login);
}
