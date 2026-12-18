import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { mapDatabaseError } from "@/lib/utils/errors";
import type {
  LotSettingsData,
  MemberOverrideItem,
  Profile,
} from "@/types/app.types";
import type { Database } from "@/types/database.types";

export interface SettingsActionResult {
  ok: boolean;
  error?: string;
}

interface RawActiveOwnerMembership {
  id: string;
  user_id: string;
  profiles: { full_name: string | null } | null;
}

export async function getLotSettingsData(
  supabase: SupabaseClient<Database>,
  lotId: string
): Promise<LotSettingsData> {
  const [settingsRes, ownersRes, permissionsRes] = await Promise.all([
    supabase
      .from("lot_settings")
      .select("*")
      .eq("lot_id", lotId)
      .single(),
    supabase
      .from("lot_memberships")
      .select("id, user_id, profiles!lot_memberships_user_id_fkey(full_name)")
      .eq("lot_id", lotId)
      .eq("role", "OWNER")
      .eq("status", "ACTIVE")
      .order("requested_at", { ascending: true }),
    supabase
      .from("member_permissions")
      .select("*")
      .eq("lot_id", lotId),
  ]);

  if (settingsRes.error) throw settingsRes.error;
  if (ownersRes.error) throw ownersRes.error;
  if (permissionsRes.error) throw permissionsRes.error;

  const permissionByUser = new Map(
    (permissionsRes.data ?? []).map((p) => [p.user_id, p])
  );

  const rawOwners = (ownersRes.data ??
    []) as unknown as RawActiveOwnerMembership[];

  const memberOverrides: MemberOverrideItem[] = rawOwners.map((owner) => {
    const perm = permissionByUser.get(owner.user_id);
    const fullName = owner.profiles?.full_name?.trim();
    return {
      membership_id: owner.id,
      user_id: owner.user_id,
      display_name: fullName || `Member #${owner.user_id.slice(0, 8)}`,
      permission_id: perm?.id ?? null,
      can_view_other_vehicle_availability:
        perm?.can_view_other_vehicle_availability ?? null,
      can_view_other_owner_identity:
        perm?.can_view_other_owner_identity ?? null,
      updated_at: perm?.updated_at ?? null,
    };
  });

  return {
    settings: settingsRes.data,
    memberOverrides,
  };
}

export async function getUserProfile(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function updateLotName(
  lotId: string,
  name: string
): Promise<SettingsActionResult> {
  try {
    const supabase = createClient();
    const { error } = await supabase
      .from("lots")
      .update({ name: name.trim() })
      .eq("id", lotId);

    if (error) {
      return { ok: false, error: mapDatabaseError(error).message };
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}

export async function updateLotAvailabilitySetting(
  lotId: string,
  ownersCanViewOtherVehicleAvailability: boolean
): Promise<SettingsActionResult> {
  try {
    const supabase = createClient();
    const { error } = await supabase
      .from("lot_settings")
      .update({
        owners_can_view_other_vehicle_availability:
          ownersCanViewOtherVehicleAvailability,
      })
      .eq("lot_id", lotId);

    if (error) {
      return { ok: false, error: mapDatabaseError(error).message };
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}

export async function saveMemberAvailabilityOverride(input: {
  lotId: string;
  targetUserId: string;
  existingPermissionId: string | null;
  value: boolean | null;
}): Promise<SettingsActionResult> {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        ok: false,
        error: "Your session has expired. Please sign in again.",
      };
    }

    // Returning to inherited lot default: remove override row if present.
    if (input.value === null) {
      if (!input.existingPermissionId) {
        return { ok: true };
      }

      const { error } = await supabase
        .from("member_permissions")
        .delete()
        .eq("id", input.existingPermissionId)
        .eq("lot_id", input.lotId);

      if (error) {
        return { ok: false, error: mapDatabaseError(error).message };
      }

      return { ok: true };
    }

    if (input.existingPermissionId) {
      const { error } = await supabase
        .from("member_permissions")
        .update({
          can_view_other_vehicle_availability: input.value,
          updated_by: user.id,
        })
        .eq("id", input.existingPermissionId)
        .eq("lot_id", input.lotId);

      if (error) {
        return { ok: false, error: mapDatabaseError(error).message };
      }

      return { ok: true };
    }

    const { error } = await supabase.from("member_permissions").insert({
      lot_id: input.lotId,
      user_id: input.targetUserId,
      can_view_other_vehicle_availability: input.value,
      updated_by: user.id,
    });

    if (error) {
      if (error.code === "42501") {
        return {
          ok: false,
          error:
            "Permission denied when creating a new member override. Confirm that authenticated users have INSERT granted on public.member_permissions.",
        };
      }
      return { ok: false, error: mapDatabaseError(error).message };
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}

export async function updateOwnProfile(input: {
  fullName: string;
  phone: string;
}): Promise<SettingsActionResult> {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        ok: false,
        error: "Your session has expired. Please sign in again.",
      };
    }

    const trimmedPhone = input.phone.trim();

    // Update only permitted profile columns — never id, created_at, or membership roles.
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: input.fullName.trim(),
        phone: trimmedPhone.length > 0 ? trimmedPhone : null,
      })
      .eq("id", user.id);

    if (error) {
      return { ok: false, error: mapDatabaseError(error).message };
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: mapDatabaseError(err).message };
  }
}
