import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { ProfileForm } from "@/components/profile/profile-form";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getCurrentUserContext } from "@/services/dashboard.service";
import type { UserContext } from "@/types/app.types";

export const metadata: Metadata = {
  title: "Profile",
};

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(ROUTES.login);
  }

  let userContext: UserContext | null = null;
  let loadError: string | null = null;

  try {
    userContext = await getCurrentUserContext(supabase, user);
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        description="Manage your personal contact information and account security."
      />

      {loadError || !userContext ? (
        <ErrorState
          title="Could not load profile"
          message={loadError ?? "Unable to retrieve your profile details."}
        />
      ) : (
        <ProfileForm
          email={userContext.email}
          profile={userContext.profile}
          isLotManager={userContext.isLotManager}
          activeLotCount={userContext.activeLotCount}
        />
      )}
    </div>
  );
}
