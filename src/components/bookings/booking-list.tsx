"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { CalendarCheck, Plus } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import type { BookingListItem } from "@/types/app.types";
import { BookingCard } from "./booking-card";

type BookingFilter =
  | "ALL"
  | "UPCOMING"
  | "ACTIVE"
  | "PAST"
  | "CANCELLED"
  | "INDEPENDENT"
  | "LOT"
  | "OWNER_BLOCK";

interface BookingListProps {
  bookings: BookingListItem[];
  currentUserId: string;
  hideSourceFilters?: boolean;
  emptyActionHref?: string;
  emptyActionLabel?: string;
}

export function BookingList({
  bookings,
  currentUserId,
  hideSourceFilters = false,
  emptyActionHref,
  emptyActionLabel,
}: BookingListProps) {
  const [filter, setFilter] = useState<BookingFilter>("ALL");
  const todayIso = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);

  const counts = useMemo(() => {
    const result: Record<BookingFilter, number> = {
      ALL: bookings.length,
      UPCOMING: 0,
      ACTIVE: 0,
      PAST: 0,
      CANCELLED: 0,
      INDEPENDENT: 0,
      LOT: 0,
      OWNER_BLOCK: 0,
    };

    for (const b of bookings) {
      if (b.status === "CANCELLED") {
        result.CANCELLED += 1;
      } else if (b.start_date > todayIso) {
        result.UPCOMING += 1;
      } else if (b.end_date < todayIso) {
        result.PAST += 1;
      } else {
        result.ACTIVE += 1;
      }

      if (b.source_type === "INDEPENDENT") result.INDEPENDENT += 1;
      else if (b.source_type === "LOT") result.LOT += 1;
      else if (b.source_type === "OWNER_BLOCK") result.OWNER_BLOCK += 1;
    }

    return result;
  }, [bookings, todayIso]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      switch (filter) {
        case "ALL":
          return true;
        case "UPCOMING":
          return b.status === "ACTIVE" && b.start_date > todayIso;
        case "ACTIVE":
          return (
            b.status === "ACTIVE" &&
            b.start_date <= todayIso &&
            b.end_date >= todayIso
          );
        case "PAST":
          return b.status === "ACTIVE" && b.end_date < todayIso;
        case "CANCELLED":
          return b.status === "CANCELLED";
        case "INDEPENDENT":
          return b.source_type === "INDEPENDENT";
        case "LOT":
          return b.source_type === "LOT";
        case "OWNER_BLOCK":
          return b.source_type === "OWNER_BLOCK";
      }
    });
  }, [bookings, filter, todayIso]);

  const filterButtons: { key: BookingFilter; label: string }[] = [
    { key: "ALL", label: "All" },
    { key: "UPCOMING", label: "Upcoming" },
    { key: "ACTIVE", label: "Active" },
    { key: "PAST", label: "Past" },
    { key: "CANCELLED", label: "Cancelled" },
    ...(hideSourceFilters
      ? []
      : [
          { key: "LOT" as const, label: "Lot Bookings" },
          { key: "INDEPENDENT" as const, label: "Independent" },
          { key: "OWNER_BLOCK" as const, label: "Owner Blocks" },
        ]),
  ];

  if (bookings.length === 0) {
    return (
      <EmptyState
        icon={<CalendarCheck className="h-5 w-5" />}
        title="No bookings recorded yet"
        description="Bookings and owner blocks you create will appear here with their vehicle assignments and status."
        action={
          emptyActionHref && emptyActionLabel ? (
            <Button asChild size="sm">
              <Link href={emptyActionHref}>
                <Plus className="h-4 w-4" />
                {emptyActionLabel}
              </Link>
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <div
        className="flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label="Filter bookings"
      >
        {filterButtons.map((btn) => (
          <Button
            key={btn.key}
            type="button"
            size="sm"
            variant={filter === btn.key ? "default" : "outline"}
            onClick={() => setFilter(btn.key)}
          >
            {btn.label} ({counts[btn.key]})
          </Button>
        ))}
      </div>

      {filteredBookings.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck className="h-5 w-5" />}
          title="No bookings in this view"
          description="Try switching filters to view other bookings or owner blocks."
        />
      ) : (
        <div className="grid gap-4">
          {filteredBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              currentUserId={currentUserId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
