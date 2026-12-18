"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { Bell, Building2, Info } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ROUTES } from "@/lib/constants/routes";
import type { NotificationListItem } from "@/types/app.types";

type NotificationFilter = "ALL" | "UNREAD" | "READ";

interface NotificationListProps {
  notifications: NotificationListItem[];
  hideLotLink?: boolean;
}

function formatNotificationType(type: string): {
  label: string;
  variant: "default" | "warning" | "success" | "secondary";
} {
  switch (type) {
    case "INDEPENDENT_BOOKING":
      return { label: "Independent Booking", variant: "default" };
    case "OWNER_BLOCK":
      return { label: "Owner Block", variant: "warning" };
    case "OWNER_RESERVATION_CANCELLED":
      return { label: "Reservation Cancelled", variant: "success" };
    default:
      return {
        label: type.replace(/_/g, " ").toLowerCase(),
        variant: "secondary",
      };
  }
}

export function NotificationList({
  notifications,
  hideLotLink = false,
}: NotificationListProps) {
  const [filter, setFilter] = useState<NotificationFilter>("ALL");

  const counts = useMemo(() => {
    let unread = 0;
    let read = 0;
    for (const item of notifications) {
      if (item.read_at) read += 1;
      else unread += 1;
    }
    return { all: notifications.length, unread, read };
  }, [notifications]);

  const filtered = useMemo(() => {
    if (filter === "UNREAD") {
      return notifications.filter((n) => !n.read_at);
    }
    if (filter === "READ") {
      return notifications.filter((n) => Boolean(n.read_at));
    }
    return notifications;
  }, [notifications, filter]);

  return (
    <div className="space-y-5">
      <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle>Notification privacy &amp; read status</AlertTitle>
        <AlertDescription>
          Shared availability notifications never include customer names or
          phone numbers. Marking notifications as read is paused until
          column-level <code>UPDATE(read_at)</code> permissions are confirmed on
          the database.
        </AlertDescription>
      </Alert>

      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="No notifications yet"
          description="Updates about independent bookings, owner blocks, and cancellations affecting your lots will appear here."
        />
      ) : (
        <>
          <div
            className="flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Filter notifications by read status"
          >
            <Button
              type="button"
              size="sm"
              variant={filter === "ALL" ? "default" : "outline"}
              onClick={() => setFilter("ALL")}
            >
              All ({counts.all})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={filter === "UNREAD" ? "default" : "outline"}
              onClick={() => setFilter("UNREAD")}
            >
              Unread ({counts.unread})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={filter === "READ" ? "default" : "outline"}
              onClick={() => setFilter("READ")}
            >
              Read ({counts.read})
            </Button>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-5 w-5" />}
              title="No notifications in this view"
              description="Switch filters to inspect other notifications."
            />
          ) : (
            <div className="space-y-3">
              {filtered.map((item) => {
                const typeBadge = formatNotificationType(item.notification_type);
                const isUnread = !item.read_at;

                return (
                  <Card
                    key={item.id}
                    className={
                      isUnread ? "border-l-4 border-l-primary" : undefined
                    }
                  >
                    <CardContent className="space-y-2 p-4">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-foreground">
                              {item.title}
                            </p>
                            {isUnread ? (
                              <Badge variant="default">Unread</Badge>
                            ) : (
                              <Badge variant="secondary">Read</Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {item.body}
                          </p>
                        </div>

                        <Badge
                          variant={typeBadge.variant}
                          className="w-fit shrink-0 capitalize"
                        >
                          {typeBadge.label}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
                        <span>
                          {format(
                            parseISO(item.created_at),
                            "dd MMM yyyy, HH:mm"
                          )}
                        </span>
                        {!hideLotLink && item.lot_id ? (
                          <Link
                            href={ROUTES.lotDetail(item.lot_id)}
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                          >
                            <Building2 className="h-3.5 w-3.5" />
                            {item.lot_name ?? "Open Lot"}
                          </Link>
                        ) : null}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
