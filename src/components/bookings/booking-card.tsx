"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import {
  Building2,
  CalendarDays,
  Car,
  Lock,
  Phone,
  User,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmationDialog } from "@/components/common/confirmation-dialog";
import { StatusBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils/cn";
import { formatInclusiveDateRange } from "@/lib/utils/dates";
import { cancelBooking } from "@/services/booking.service";
import type { BookingListItem } from "@/types/app.types";

interface BookingCardProps {
  booking: BookingListItem;
  currentUserId: string;
}

export function BookingCard({ booking, currentUserId }: BookingCardProps) {
  const router = useRouter();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const isOwnerBlock = booking.source_type === "OWNER_BLOCK";
  const isCreator = booking.created_by === currentUserId;
  const canCancel = isCreator && booking.status === "ACTIVE";
  const dayCount =
    differenceInCalendarDays(
      parseISO(booking.end_date),
      parseISO(booking.start_date)
    ) + 1;

  async function handleConfirmCancel() {
    setCancelling(true);
    const result = await cancelBooking(booking.id);
    setCancelling(false);

    if (!result.ok) {
      toast.error(result.error ?? "Unable to cancel booking.");
      return;
    }

    toast.success(
      isOwnerBlock ? "Owner block cancelled" : "Booking cancelled"
    );
    setCancelOpen(false);
    router.refresh();
  }

  return (
    <>
      <Card
        className={cn(
          isOwnerBlock && "border-l-4 border-l-amber-500",
          booking.status === "CANCELLED" && "opacity-75"
        )}
      >
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                {isOwnerBlock ? (
                  <Lock className="h-4 w-4 text-amber-600" />
                ) : (
                  <CalendarDays className="h-4 w-4 text-primary" />
                )}
                <p className="text-base font-semibold text-foreground">
                  {formatInclusiveDateRange(
                    booking.start_date,
                    booking.end_date
                  )}
                </p>
                <span className="text-xs text-muted-foreground">
                  ({dayCount} {dayCount === 1 ? "day" : "days"})
                </span>
              </div>

              {booking.source_type === "LOT" ? (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Building2 className="h-3.5 w-3.5 shrink-0" />
                  {!isCreator ? <span>Booked by</span> : null}
                  {booking.lot_id ? (
                    <Link
                      href={ROUTES.lotDetail(booking.lot_id)}
                      className="font-medium hover:text-primary hover:underline"
                    >
                      {booking.lot_name ?? "Vehicle Lot"}
                    </Link>
                  ) : (
                    <span className="font-medium">
                      {booking.lot_name ?? "Vehicle Lot Manager"}
                    </span>
                  )}
                </p>
              ) : isOwnerBlock ? (
                <p className="text-xs text-amber-700">
                  Owner Unavailable Block (not a customer booking)
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Independent Owner Booking
                </p>
              )}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <StatusBadge status={booking.source_type} />
              <StatusBadge status={booking.status} />
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 pb-4">
          {booking.vehicles.length > 0 ? (
            <div className="space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {booking.vehicles.length === 1 ? "Vehicle" : `Vehicles (${booking.vehicles.length})`}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {booking.vehicles.map((v) => (
                  <Badge key={v.vehicle_id} variant="secondary" className="gap-1.5 py-1">
                    <Car className="h-3 w-3" />
                    <span>
                      {v.registration_number ??
                        `Vehicle #${v.vehicle_id.slice(0, 8)}`}
                      {v.vehicle_type ? ` · ${v.vehicle_type}` : ""}
                    </span>
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}

          {!isOwnerBlock && !isCreator ? (
            <p className="rounded-lg bg-secondary/50 px-3 py-2 text-xs text-muted-foreground">
              Booked by lot manager for your vehicle. Customer details remain
              private to the booking creator.
            </p>
          ) : null}

          {!isOwnerBlock &&
          isCreator &&
          (booking.customer_name || booking.customer_phone) ? (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-lg bg-secondary/50 px-3 py-2 text-xs text-foreground">
              {booking.customer_name ? (
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                  {booking.customer_name}
                </span>
              ) : null}
              {booking.customer_phone ? (
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <Phone className="h-3.5 w-3.5" />
                  {booking.customer_phone}
                </span>
              ) : null}
            </div>
          ) : null}

          {booking.notes ? (
            <p className="whitespace-pre-wrap text-sm text-muted-foreground">
              {booking.notes}
            </p>
          ) : null}

          <p className="text-[11px] text-muted-foreground">
            Created {format(parseISO(booking.created_at), "dd MMM yyyy, HH:mm")}
            {booking.cancelled_at
              ? ` · Cancelled ${format(parseISO(booking.cancelled_at), "dd MMM yyyy, HH:mm")}`
              : ""}
          </p>
        </CardContent>

        {canCancel ? (
          <CardFooter className="border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive hover:bg-red-50 hover:text-destructive"
              onClick={() => setCancelOpen(true)}
            >
              <XCircle className="h-4 w-4" />
              {isOwnerBlock ? "Cancel Owner Block" : "Cancel Booking"}
            </Button>
          </CardFooter>
        ) : null}
      </Card>

      <ConfirmationDialog
        open={cancelOpen}
        onOpenChange={(nextOpen) => {
          if (!cancelling) {
            setCancelOpen(nextOpen);
          }
        }}
        title="Are you sure you want to cancel this booking?"
        description="Cancelling immediately releases vehicle availability across all lots. The cancelled record will be preserved in your booking history."
        confirmLabel={isOwnerBlock ? "Cancel Block" : "Cancel Booking"}
        destructive
        loading={cancelling}
        onConfirm={handleConfirmCancel}
      />
    </>
  );
}
