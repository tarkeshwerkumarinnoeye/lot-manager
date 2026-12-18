import { NextResponse, type NextRequest } from "next/server";
import { ROUTES } from "@/lib/constants/routes";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const fallbackOrigin = new URL(request.url).origin;
  const isLocalEnv = process.env.NODE_ENV === "development";
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  const redirectOrigin =
    !isLocalEnv && forwardedHost
      ? `${forwardedProto}://${forwardedHost}`
      : fallbackOrigin;

  if (getSupabasePublicConfig()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }

  return NextResponse.redirect(`${redirectOrigin}${ROUTES.login}`, {
    status: 303,
  });
}
