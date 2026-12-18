import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { format, parseISO } from "date-fns";
import {
  Bell,
  Building2,
  CalendarCheck,
  Car,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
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
import {
  getCurrentUserContext,
  getDashboardSummary,
} from "@/services/dashboard.service";
import type { DashboardSummary } from "@/types/app.types";

export const metadata: Metadata = {
  title: "Dashboard",
};

export const dynamic = "force-dynamic";

function formatDateRange(startDate: string, endDate: string): string {
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  if (startDate === endDate) {
    return format(start, "dd MMM yyyy");
  }
  return `${format(start, "dd MMM yyyy")} – ${format(end, "dd MMM yyyy")}`;
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(ROUTES.login);
  }

  const userContext = await getCurrentUserContext(supabase, user);

  let summary: DashboardSummary | null = null;
  let loadError: string | null = null;

  try {
    summary = await getDashboardSummary(supabase, userContext);
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  const displayName =
    userContext.profile?.full_name?.trim() ||
    userContext.email.split("@")[0] ||
    "there";

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome, ${displayName}`}
        description={
          userContext.isLotManager
            ? "Overview of your managed lots, vehicle fleet, upcoming bookings, and notifications."
            : "Overview of your vehicles, lot associations, upcoming bookings, and notifications."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={userContext.isLotManager ? "default" : "secondary"}>
              <ShieldCheck className="mr-1 h-3.5 w-3.5" />
              {userContext.isLotManager ? "Lot Manager & Owner" : "Vehicle Owner"}
            </Badge>
            <Button asChild size="sm">
              <Link href={ROUTES.vehicleNew}>
                <Plus className="h-4 w-4" />
                Add Vehicle
              </Link>
            </Button>
          </div>
        }
      />

      {loadError || !summary ? (
        <ErrorState
          title="Could not load dashboard summary"
          message={
            loadError ??
            "We could not retrieve your summary data. Please refresh the page."
          }
        />
      ) : (
        <>
          <section className="space-y-3" aria-labelledby="owner-overview-heading">
            <h2
              id="owner-overview-heading"
              className="text-sm font-semibold uppercase tracking-wide text-muted-foreground"
            >
              My Vehicles &amp; Schedule
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <StatCard
                label="Total Vehicles"
                value={summary.ownerStats.totalVehicles}
                helperText="Registered under your account"
                icon={<Car className="h-5 w-5" />}
              />
              <StatCard
                label="Active Vehicles"
                value={summary.ownerStats.activeVehicles}
                helperText="Available for lot submissions"
                icon={<CheckCircle2 className="h-5 w-5" />}
                tone="success"
              />
              <StatCard
                label="Pending Approvals"
                value={summary.ownerStats.pendingVehicleApprovals}
                helperText="Awaiting manager review"
                icon={<Clock className="h-5 w-5" />}
                tone={
                  summary.ownerStats.pendingVehicleApprovals > 0
                    ? "warning"
                    : "default"
                }
              />
              <StatCard
                label="Upcoming Bookings"
                value={summary.ownerStats.upcomingBookings}
                helperText="Yours & lot bookings on your vehicles"
                icon={<CalendarCheck className="h-5 w-5" />}
              />
              <StatCard
                label="Owner Blocks"
                value={summary.ownerStats.activeOwnerBlocks}
                helperText="Maintenance / personal blocks"
                icon={<Lock className="h-5 w-5" />}
                tone={
                  summary.ownerStats.activeOwnerBlocks > 0
                    ? "warning"
                    : "default"
                }
              />
            </div>
          </section>

          {summary.managerStats ? (
            <section
              className="space-y-3"
              aria-labelledby="manager-overview-heading"
            >
              <h2
                id="manager-overview-heading"
                className="text-sm font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Managed Lots Overview
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <StatCard
                  label="Managed Lots"
                  value={summary.managerStats.totalManagedLots}
                  helperText="Active manager role"
                  icon={<Building2 className="h-5 w-5" />}
                />
                <StatCard
                  label="Active Members"
                  value={summary.managerStats.activeLotMembers}
                  helperText="Across managed lots"
                  icon={<Users className="h-5 w-5" />}
                  tone="success"
                />
                <StatCard
                  label="Membership Requests"
                  value={summary.managerStats.pendingMembershipRequests}
                  helperText="Pending your review"
                  icon={<Clock className="h-5 w-5" />}
                  tone={
                    summary.managerStats.pendingMembershipRequests > 0
                      ? "warning"
                      : "default"
                  }
                />
                <StatCard
                  label="Vehicle Approvals"
                  value={summary.managerStats.pendingVehicleApprovals}
                  helperText="Pending lot submissions"
                  icon={<Car className="h-5 w-5" />}
                  tone={
                    summary.managerStats.pendingVehicleApprovals > 0
                      ? "warning"
                      : "default"
                  }
                />
                <StatCard
                  label="Upcoming Lot Bookings"
                  value={summary.managerStats.upcomingLotBookings}
                  helperText="Created by you"
                  icon={<CalendarCheck className="h-5 w-5" />}
                />
              </div>
            </section>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
                <div className="space-y-1">
                  <CardTitle>Upcoming Bookings</CardTitle>
                  <CardDescription>
                    Active bookings you created and lot bookings on your
                    vehicles.
                  </CardDescription>
                </div>
                <Button asChild variant="ghost" size="sm" className="shrink-0">
                  <Link href={ROUTES.bookings}>View all</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {summary.upcomingBookings.length === 0 ? (
                  <EmptyState
                    icon={<CalendarCheck className="h-5 w-5" />}
                    title="No upcoming bookings"
                    description="Your active lot bookings, independent bookings, and owner blocks will appear here once created."
                  />
                ) : (
                  <ul className="divide-y divide-border">
                    {summary.upcomingBookings.map((booking) => (
                      <li
                        key={booking.id}
                        className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-sm font-medium text-foreground">
                            {formatDateRange(
                              booking.start_date,
                              booking.end_date
                            )}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {!booking.is_creator
                              ? `Booked by ${booking.lot_name ?? "Vehicle Lot"}${
                                  booking.vehicle_labels.length > 0
                                    ? ` · ${booking.vehicle_labels.join(", ")}`
                                    : ""
                                }`
                              : booking.source_type === "OWNER_BLOCK"
                                ? booking.notes || "Vehicle marked unavailable"
                                : booking.customer_name ||
                                  "Customer details on file"}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <StatusBadge status={booking.source_type} />
                          <StatusBadge status={booking.status} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
                <div className="space-y-1">
                  <CardTitle>Recent Notifications</CardTitle>
                  <CardDescription>
                    Availability updates relevant to your vehicles and lots.
                  </CardDescription>
                </div>
                <Button asChild variant="ghost" size="sm" className="shrink-0">
                  <Link href={ROUTES.notifications}>View all</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {summary.recentNotifications.length === 0 ? (
                  <EmptyState
                    icon={<Bell className="h-5 w-5" />}
                    title="You're all caught up"
                    description="Notifications about vehicle availability changes in your lots will show up here."
                  />
                ) : (
                  <ul className="divide-y divide-border">
                    {summary.recentNotifications.map((notification) => (
                      <li
                        key={notification.id}
                        className="space-y-1 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-foreground">
                            {notification.title}
                          </p>
                          {!notification.read_at ? (
                            <Badge variant="default" className="shrink-0">
                              Unread
                            </Badge>
                          ) : null}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {notification.body}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {format(
                            parseISO(notification.created_at),
                            "dd MMM yyyy, HH:mm"
                          )}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Pending Requests &amp; Quick Actions</CardTitle>
              <CardDescription>
                Manage your registered vehicles and track pending requests.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-lg border border-border bg-secondary/40 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Your Pending Lot Requests
                </p>
                <p className="mt-1 text-xl font-semibold text-foreground">
                  {summary.pendingOwnerMembershipRequests}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Membership requests awaiting approval
                </p>
              </div>

              <div className="rounded-lg border border-border bg-secondary/40 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Active Lot Memberships
                </p>
                <p className="mt-1 text-xl font-semibold text-foreground">
                  {userContext.activeLotCount}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Lots where you have active access
                </p>
              </div>

              <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-secondary/40 p-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Quick Actions
                  </p>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    Vehicles &amp; Lots
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Register vehicles, join an existing lot, or create your own lot
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link href={ROUTES.vehicleNew}>
                      <Plus className="h-3.5 w-3.5" />
                      Add Vehicle
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href={ROUTES.bookingNew}>Create Booking</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href={ROUTES.calendar}>Availability Calendar</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href={ROUTES.lotJoin}>Join Lot</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href={ROUTES.lotNew}>Create Lot</Link>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
