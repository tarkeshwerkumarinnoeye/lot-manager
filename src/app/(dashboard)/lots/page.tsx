import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { format, parseISO } from "date-fns";
import { Building2, Plus, UserPlus } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { LotCard } from "@/components/lots/lot-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getUserLotsOverview } from "@/services/lot.service";
import type { UserLotsOverviewData } from "@/types/app.types";

export const metadata: Metadata = {
  title: "My Lots",
};

export const dynamic = "force-dynamic";

export default async function LotsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(ROUTES.login);
  }

  let data: UserLotsOverviewData | null = null;
  let loadError: string | null = null;

  try {
    data = await getUserLotsOverview(supabase, user.id);
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="My Lots"
        description="Manage your lots, review membership requests, and submit vehicles for lot approval."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
              <Link href={ROUTES.lotJoin}>
                <UserPlus className="h-4 w-4" />
                Join Lot
              </Link>
            </Button>
            <Button asChild>
              <Link href={ROUTES.lotNew}>
                <Plus className="h-4 w-4" />
                Create Lot
              </Link>
            </Button>
          </div>
        }
      />

      {loadError || !data ? (
        <ErrorState
          title="Could not load your lots"
          message={loadError ?? "Unable to retrieve lot memberships right now."}
        />
      ) : (
        <>
          <section className="space-y-4" aria-labelledby="active-lots-heading">
            <h2
              id="active-lots-heading"
              className="text-sm font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Active Lots ({data.activeLots.length})
            </h2>

            {data.activeLots.length === 0 ? (
              <EmptyState
                icon={<Building2 className="h-5 w-5" />}
                title="You are not an active member of any lot yet"
                description="Join an existing vehicle lot using a Lot ID from a manager, or create your own lot to coordinate vehicles."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button asChild variant="outline">
                      <Link href={ROUTES.lotJoin}>
                        <UserPlus className="h-4 w-4" />
                        Join Lot
                      </Link>
                    </Button>
                    <Button asChild>
                      <Link href={ROUTES.lotNew}>
                        <Plus className="h-4 w-4" />
                        Create Lot
                      </Link>
                    </Button>
                  </div>
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {data.activeLots.map((lot) => (
                  <LotCard key={lot.membership_id} lot={lot} />
                ))}
              </div>
            )}
          </section>

          {data.otherRequests.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Membership Requests &amp; Past Lots</CardTitle>
                <CardDescription>
                  Pending join requests and non-active lot membership records.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="divide-y divide-border">
                  {data.otherRequests.map((req) => (
                    <li
                      key={req.id}
                      className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate text-sm font-medium text-foreground">
                          {req.lot_name ?? (
                            <span className="font-mono text-xs">
                              Lot {req.lot_id.slice(0, 8)}...
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Requested{" "}
                          {format(parseISO(req.requested_at), "dd MMM yyyy")}
                          {req.reviewed_at
                            ? ` · Reviewed ${format(parseISO(req.reviewed_at), "dd MMM yyyy")}`
                            : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <StatusBadge status={req.status} className="w-fit" />
                        {req.status === "REMOVED" || req.status === "REJECTED" ? (
                          <Button asChild size="sm" variant="outline">
                            <Link href={ROUTES.lotJoin}>Rejoin</Link>
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
