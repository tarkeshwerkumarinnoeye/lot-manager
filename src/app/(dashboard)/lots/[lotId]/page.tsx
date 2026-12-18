import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { format, parseISO } from "date-fns";
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  Car,
  Clock,
  Users,
} from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { StatCard } from "@/components/common/stat-card";
import { CopyLotIdButton } from "@/components/lots/copy-lot-id-button";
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
import { getLotOverviewStats, getLotShellData } from "@/services/lot.service";
import type { LotOverviewStats } from "@/types/app.types";

export const metadata: Metadata = {
  title: "Lot Overview",
};

export const dynamic = "force-dynamic";

interface LotOverviewPageProps {
  params: Promise<{ lotId: string }>;
}

export default async function LotOverviewPage({
  params,
}: LotOverviewPageProps) {
  const { lotId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(ROUTES.login);
  }

  const shell = await getLotShellData(supabase, user.id, lotId);
  if (!shell) {
    notFound();
  }

  let stats: LotOverviewStats | null = null;
  let loadError: string | null = null;

  try {
    stats = await getLotOverviewStats(
      supabase,
      shell.lot.id,
      user.id,
      shell.isManager
    );
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  if (loadError || !stats) {
    return (
      <ErrorState
        title="Could not load lot overview"
        message={loadError ?? "Unable to load overview statistics."}
      />
    );
  }

  const totalPending =
    stats.pendingMembershipCount + stats.pendingVehicleCount;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Members"
          value={
            stats.activeMemberCount !== null ? stats.activeMemberCount : "—"
          }
          helperText={
            shell.isManager
              ? "Approved owners & managers"
              : "Visible to lot managers"
          }
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          label={shell.isManager ? "Approved Vehicles" : "Your Approved Vehicles"}
          value={stats.approvedVehicleCount}
          helperText={
            shell.isManager
              ? "Ready for lot bookings"
              : "Your vehicles approved in this lot"
          }
          icon={<Car className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          label="Pending Requests"
          value={totalPending}
          helperText={
            shell.isManager
              ? `${stats.pendingMembershipCount} member · ${stats.pendingVehicleCount} vehicle`
              : "Your pending vehicle submissions"
          }
          icon={<Clock className="h-5 w-5" />}
          tone={totalPending > 0 ? "warning" : "default"}
        />
        <StatCard
          label="Upcoming Bookings"
          value={stats.upcomingBookingCount}
          helperText="Active lot bookings you created"
          icon={<CalendarCheck className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              Lot Details
            </CardTitle>
            <CardDescription>
              Core record and invitation identifier for this lot.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Lot Name
                </dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {shell.lot.name}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Created On
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {format(parseISO(shell.lot.created_at), "dd MMM yyyy")}
                </dd>
              </div>
              {shell.isManager ? (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Invitation Lot ID
                  </dt>
                  <dd className="mt-1.5 flex flex-wrap items-center gap-2">
                    <code className="rounded bg-secondary px-2.5 py-1 font-mono text-xs text-foreground break-all">
                      {shell.lot.id}
                    </code>
                    <CopyLotIdButton lotId={shell.lot.id} />
                  </dd>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Vehicle owners can enter this Lot ID on the Join Lot screen
                    to request membership.
                  </p>
                </div>
              ) : null}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              {shell.isManager
                ? "Review pending join requests and vehicle submissions."
                : "Submit your vehicles and view your membership status."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              {shell.isManager ? (
                <Button asChild size="sm">
                  <Link href={ROUTES.lotBookingNew(shell.lot.id)}>
                    Create Lot Booking
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              ) : null}
              <Button
                asChild
                size="sm"
                variant={shell.isManager ? "outline" : "default"}
              >
                <Link href={ROUTES.lotVehicles(shell.lot.id)}>
                  {shell.isManager ? "Review & Manage Vehicles" : "My Lot Vehicles"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={ROUTES.lotBookings(shell.lot.id)}>
                  Lot Bookings
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={ROUTES.lotAvailability(shell.lot.id)}>
                  Availability
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={ROUTES.lotMembers(shell.lot.id)}>
                  {shell.isManager ? "Manage Members" : "My Membership"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              {shell.isManager ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={ROUTES.lotSettings(shell.lot.id)}>
                    Lot Settings
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
