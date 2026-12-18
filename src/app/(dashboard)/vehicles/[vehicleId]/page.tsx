import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { format, parseISO } from "date-fns";
import {
  Archive,
  ArrowLeft,
  Building2,
  CalendarDays,
  Car,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { VehicleDetailActions } from "@/components/vehicles/vehicle-detail-actions";
import { ROUTES } from "@/lib/constants/routes";
import { createClient } from "@/lib/supabase/server";
import { formatInclusiveDateRange } from "@/lib/utils/dates";
import { mapDatabaseError } from "@/lib/utils/errors";
import { getOwnedVehicleById } from "@/services/vehicle.service";
import type { VehicleDetailData } from "@/types/app.types";

export const metadata: Metadata = {
  title: "Vehicle Details",
};

export const dynamic = "force-dynamic";

interface VehicleDetailPageProps {
  params: Promise<{ vehicleId: string }>;
}

export default async function VehicleDetailPage({
  params,
}: VehicleDetailPageProps) {
  const { vehicleId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(ROUTES.login);
  }

  let data: VehicleDetailData | null = null;
  let loadError: string | null = null;

  try {
    data = await getOwnedVehicleById(supabase, user.id, vehicleId);
  } catch (err) {
    loadError = mapDatabaseError(err).message;
  }

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Vehicle Details"
          actions={
            <Button asChild variant="outline" size="sm">
              <Link href={ROUTES.vehicles}>
                <ArrowLeft className="h-4 w-4" />
                Back to My Vehicles
              </Link>
            </Button>
          }
        />
        <ErrorState title="Could not load vehicle" message={loadError} />
      </div>
    );
  }

  if (!data) {
    notFound();
  }

  const { vehicle, activeLots, reservations } = data;
  const makeModel = [vehicle.make, vehicle.model].filter(Boolean).join(" ");

  return (
    <div className="space-y-6">
      <div className="flex items-center">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link href={ROUTES.vehicles}>
            <ArrowLeft className="h-4 w-4" />
            Back to My Vehicles
          </Link>
        </Button>
      </div>

      <PageHeader
        title={vehicle.registration_number}
        description={
          makeModel
            ? `${vehicle.vehicle_type} · ${makeModel}`
            : vehicle.vehicle_type
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={vehicle.is_active ? "ACTIVE" : "ARCHIVED"} />
            <VehicleDetailActions vehicle={vehicle} activeLots={activeLots} />
          </div>
        }
      />

      {!vehicle.is_active ? (
        <Alert variant="warning">
          <Archive className="h-4 w-4" />
          <AlertTitle>This vehicle is archived</AlertTitle>
          <AlertDescription>
            Archived vehicles cannot be edited or used for new bookings. Historical
            lot associations and reservations remain preserved for your records.
            {vehicle.archived_at
              ? ` Archived on ${format(parseISO(vehicle.archived_at), "dd MMM yyyy, HH:mm")}.`
              : ""}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Car className="h-5 w-5 text-primary" />
              Vehicle Specifications
            </CardTitle>
            <CardDescription>
              Master details stored for this vehicle.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Registration Number
                </dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {vehicle.registration_number}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Normalized Registration
                </dt>
                <dd className="mt-1 font-mono text-sm text-foreground">
                  {vehicle.registration_number_normalized ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Vehicle Type
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {vehicle.vehicle_type}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Make &amp; Model
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {makeModel || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Color
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {vehicle.color || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Seat Count
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {vehicle.seat_count !== null ? `${vehicle.seat_count} seats` : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Registered On
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {format(parseISO(vehicle.created_at), "dd MMM yyyy")}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Last Updated
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {format(parseISO(vehicle.updated_at), "dd MMM yyyy, HH:mm")}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Notes
                </dt>
                <dd className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                  {vehicle.notes || "No notes added."}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              Lot Associations
            </CardTitle>
            <CardDescription>
              Approval status across vehicle lots.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {vehicle.lot_associations.length === 0 ? (
              <EmptyState
                icon={<Building2 className="h-5 w-5" />}
                title="No lot associations"
                description="Submit this vehicle to an active lot so its manager can approve it for bookings."
                className="px-4 py-6"
              />
            ) : (
              <ul className="divide-y divide-border">
                {vehicle.lot_associations.map((assoc) => (
                  <li
                    key={assoc.id}
                    className="flex items-start justify-between gap-2 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate text-sm font-medium text-foreground">
                        {assoc.lot_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Submitted{" "}
                        {format(parseISO(assoc.submitted_at), "dd MMM yyyy")}
                      </p>
                    </div>
                    <StatusBadge status={assoc.status} className="shrink-0" />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-primary" />
            Reservation History &amp; Schedule
          </CardTitle>
          <CardDescription>
            Global reservations recorded for this vehicle across all lots and
            independent bookings (inclusive dates).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {reservations.length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="h-5 w-5" />}
              title="No reservations recorded"
              description="Active and past reservations for this vehicle will appear here once bookings or owner blocks are created."
            />
          ) : (
            <ul className="divide-y divide-border">
              {reservations.map((reservation) => (
                <li
                  key={reservation.id}
                  className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-foreground">
                      {formatInclusiveDateRange(
                        reservation.start_date,
                        reservation.end_date_inclusive
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Recorded on{" "}
                      {format(parseISO(reservation.created_at), "dd MMM yyyy, HH:mm")}
                    </p>
                  </div>
                  <StatusBadge status={reservation.status} className="w-fit" />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
