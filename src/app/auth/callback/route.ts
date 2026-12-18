import { NextResponse, type NextRequest } from "next/server";
import { ROUTES } from "@/lib/constants/routes";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return ROUTES.dashboard;
  }
  return rawNext;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = getSafeNextPath(searchParams.get("next"));

  if (!getSupabasePublicConfig()) {
    return NextResponse.redirect(`${origin}${ROUTES.login}`);
  }

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      if (data.user) {
        const metadataPhone =
          typeof data.user.user_metadata?.phone === "string"
            ? data.user.user_metadata.phone.trim()
            : "";

        if (metadataPhone) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("phone")
            .eq("id", data.user.id)
            .maybeSingle();

          if (profile && !profile.phone) {
            await supabase
              .from("profiles")
              .update({ phone: metadataPhone })
              .eq("id", data.user.id);
          }
        }
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(
    `${origin}${ROUTES.login}?error=auth_callback_failed`
  );
}
