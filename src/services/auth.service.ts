import { createClient } from "@/lib/supabase/client";
import { ROUTES } from "@/lib/constants/routes";
import { mapAuthError } from "@/lib/utils/errors";
import type {
  ForgotPasswordFormValues,
  LoginFormValues,
  RegisterFormValues,
  ResetPasswordFormValues,
} from "@/lib/validations/auth";

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  needsEmailConfirmation?: boolean;
}

function getAppOrigin(): string {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return process.env.NEXT_PUBLIC_APP_URL ?? "";
}

export async function signInWithPassword(
  values: LoginFormValues
): Promise<AuthActionResult> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: values.email.trim(),
      password: values.password,
    });

    if (error) {
      return { ok: false, error: mapAuthError(error) };
    }

    // Backfill phone from signup metadata if profile phone is still empty.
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

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.message.includes("Missing Supabase configuration")
          ? err.message
          : mapAuthError(err),
    };
  }
}

export async function signUpWithEmail(
  values: RegisterFormValues
): Promise<AuthActionResult> {
  try {
    const supabase = createClient();
    const origin = getAppOrigin();
    const emailRedirectTo = origin
      ? `${origin}${ROUTES.authCallback}?next=${encodeURIComponent(ROUTES.dashboard)}`
      : undefined;

    const fullName = values.fullName.trim();
    const phone = values.phone.trim();

    const { data, error } = await supabase.auth.signUp({
      email: values.email.trim(),
      password: values.password,
      options: {
        emailRedirectTo,
        data: {
          full_name: fullName,
          phone,
        },
      },
    });

    if (error) {
      return { ok: false, error: mapAuthError(error) };
    }

    // When email confirmation is off, a session is active immediately and we can
    // ensure profile phone/full_name are synced via the profile_update_self RLS policy.
    if (data.session && data.user) {
      await supabase
        .from("profiles")
        .update({
          full_name: fullName,
          phone,
        })
        .eq("id", data.user.id);

      return { ok: true, needsEmailConfirmation: false };
    }

    return { ok: true, needsEmailConfirmation: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.message.includes("Missing Supabase configuration")
          ? err.message
          : mapAuthError(err),
    };
  }
}

export async function requestPasswordReset(
  values: ForgotPasswordFormValues
): Promise<AuthActionResult> {
  try {
    const supabase = createClient();
    const origin = getAppOrigin();
    const redirectTo = origin
      ? `${origin}${ROUTES.authCallback}?next=${encodeURIComponent(ROUTES.resetPassword)}`
      : undefined;

    const { error } = await supabase.auth.resetPasswordForEmail(
      values.email.trim(),
      { redirectTo }
    );

    if (error) {
      return { ok: false, error: mapAuthError(error) };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.message.includes("Missing Supabase configuration")
          ? err.message
          : mapAuthError(err),
    };
  }
}

export async function updateUserPassword(
  values: ResetPasswordFormValues
): Promise<AuthActionResult> {
  try {
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({
      password: values.password,
    });

    if (error) {
      return { ok: false, error: mapAuthError(error) };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.message.includes("Missing Supabase configuration")
          ? err.message
          : mapAuthError(err),
    };
  }
}

export async function signOutUser(): Promise<AuthActionResult> {
  try {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { ok: false, error: mapAuthError(error) };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: mapAuthError(err) };
  }
}
