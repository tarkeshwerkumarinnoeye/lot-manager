import { NextResponse, type NextRequest } from "next/server";
import { ROUTES } from "@/lib/constants/routes";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const origin = new URL(request.url).origin;

  if (getSupabasePublicConfig()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }

  return NextResponse.redirect(`${origin}${ROUTES.login}`, { status: 303 });
}
