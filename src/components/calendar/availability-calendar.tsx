"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  addDays,
  addMonths,
  addWeeks,
  differenceInCalendarDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subWeeks,
} from "date-fns";
import {
  AlertCircle,
  Building2,
  CalendarDays,
  Car,
  ChevronLeft,
  ChevronRight,
  Lock,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { StatusBadge } from "@/components/common/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils/cn";
import { formatInclusiveDateRange } from "@/lib/utils/dates";
import { fetchClientCalendarEvents } from "@/services/availability.service";
import type {
  CalendarContextData,
  CalendarEventItem,
  CalendarEventKind,
} from "@/types/app.types";

type CalendarViewMode = "month" | "week" | "day";

interface AvailabilityCalendarProps {
  userId: string;
  context: CalendarContextData;
  initialEvents: CalendarEventItem[];
  initialDateIso: string;
  lockedLotId?: string;
  defaultLotId?: string;
  defaultVehicleId?: string;
}

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const EVENT_STYLES: Record<
  CalendarEventKind,
  {
    label: string;
    pillClass: string;
    dotClass: string;
    badgeVariant: "default" | "success" | "warning" | "secondary" | "outline";
  }
> = {
  LOT_BOOKING: {
    label: "Lot reservation",
    pillClass:
      "border-indigo-200 bg-indigo-50 text-indigo-900 hover:bg-indigo-100",
    dotClass: "bg-indigo-600",
    badgeVariant: "default",
  },
  INDEPENDENT_BOOKING: {
    label: "Independent reservation",
    pillClass:
      "border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100",
    dotClass: "bg-emerald-600",
    badgeVariant: "success",
  },
  OWNER_BLOCK: {
    label: "Owner unavailable",
    pillClass:
      "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100",
    dotClass: "bg-amber-500",
    badgeVariant: "warning",
  },
  SHARED_RESERVATION: {
    label: "Reserved (Unavailable)",
    pillClass: "border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100",
    dotClass: "bg-sky-600",
    badgeVariant: "outline",
  },
  CANCELLED: {
    label: "Cancelled entry",
    pillClass:
      "border-slate-200 bg-slate-100 text-slate-500 line-through hover:bg-slate-200/70",
    dotClass: "bg-slate-400",
    badgeVariant: "secondary",
  },
};

function getVisibleWindow(
  anchorDate: Date,
  view: CalendarViewMode
): { start: Date; end: Date; startIso: string; endIso: string } {
  if (view === "month") {
    const start = startOfWeek(startOfMonth(anchorDate), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(anchorDate), { weekStartsOn: 1 });
    return {
      start,
      end,
      startIso: format(start, "yyyy-MM-dd"),
      endIso: format(end, "yyyy-MM-dd"),
    };
  }

  if (view === "week") {
    const start = startOfWeek(anchorDate, { weekStartsOn: 1 });
    const end = endOfWeek(anchorDate, { weekStartsOn: 1 });
    return {
      start,
      end,
      startIso: format(start, "yyyy-MM-dd"),
      endIso: format(end, "yyyy-MM-dd"),
    };
  }

  const iso = format(anchorDate, "yyyy-MM-dd");
  return {
    start: anchorDate,
    end: anchorDate,
    startIso: iso,
    endIso: iso,
  };
}

export function AvailabilityCalendar({
  userId,
  context,
  initialEvents,
  initialDateIso,
  lockedLotId,
  defaultLotId,
  defaultVehicleId,
}: AvailabilityCalendarProps) {
  const todayIso = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);
  const [view, setView] = useState<CalendarViewMode>("month");
  const [anchorDate, setAnchorDate] = useState<Date>(() =>
    parseISO(initialDateIso)
  );
  const [selectedDayIso, setSelectedDayIso] = useState<string>(initialDateIso);

  const validInitialLot: string | "ALL" = lockedLotId
    ? lockedLotId
    : defaultLotId && context.activeLots.some((l) => l.id === defaultLotId)
      ? defaultLotId
      : "ALL";

  const validInitialVehicle: string | "ALL" =
    defaultVehicleId && context.vehicles.some((v) => v.id === defaultVehicleId)
      ? defaultVehicleId
      : "ALL";

  const [selectedLotId, setSelectedLotId] = useState<string | "ALL">(
    validInitialLot
  );
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | "ALL">(
    validInitialVehicle
  );
  const [showCancelled, setShowCancelled] = useState(false);

  const [events, setEvents] = useState<CalendarEventItem[]>(initialEvents);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEventItem | null>(
    null
  );

  const isFirstRenderRef = useRef(true);
  const requestIdRef = useRef(0);

  const visibleWindow = useMemo(
    () => getVisibleWindow(anchorDate, view),
    [anchorDate, view]
  );

  const refreshEvents = useCallback(
    async (startIso: string, endIso: string, lotFilter: string | "ALL") => {
      const reqId = ++requestIdRef.current;
      setLoading(true);
      setError(null);

      const res = await fetchClientCalendarEvents({
        userId,
        startDate: startIso,
        endDate: endIso,
        lotId: lotFilter,
        activeLots: context.activeLots,
        vehicles: context.vehicles,
        lotVehicleIds: context.lotVehicleIds,
      });

      if (reqId !== requestIdRef.current) return;

      setLoading(false);
      if (!res.ok) {
        setError(res.error ?? "Unable to load vehicle availability.");
        return;
      }
      setEvents(res.events);
    },
    [userId, context.activeLots, context.vehicles, context.lotVehicleIds]
  );

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    void refreshEvents(
      visibleWindow.startIso,
      visibleWindow.endIso,
      selectedLotId
    );
  }, [
    visibleWindow.startIso,
    visibleWindow.endIso,
    selectedLotId,
    refreshEvents,
  ]);

  const vehicleOptions = useMemo(() => {
    if (selectedLotId === "ALL") {
      return context.vehicles;
    }
    const allowedIds = new Set(context.lotVehicleIds[selectedLotId] ?? []);
    return context.vehicles.filter((v) => allowedIds.has(v.id));
  }, [context.vehicles, context.lotVehicleIds, selectedLotId]);

  const effectiveVehicleFilter = useMemo(() => {
    if (selectedVehicleId === "ALL") return "ALL";
    return vehicleOptions.some((v) => v.id === selectedVehicleId)
      ? selectedVehicleId
      : "ALL";
  }, [selectedVehicleId, vehicleOptions]);

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      if (!showCancelled && event.status === "CANCELLED") return false;
      if (
        effectiveVehicleFilter !== "ALL" &&
        event.vehicle_id !== effectiveVehicleFilter
      ) {
        return false;
      }
      return true;
    });
  }, [events, showCancelled, effectiveVehicleFilter]);

  const daysInView = useMemo(
    () =>
      eachDayOfInterval({
        start: visibleWindow.start,
        end: visibleWindow.end,
      }),
    [visibleWindow.start, visibleWindow.end]
  );

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEventItem[]>();
    for (const day of daysInView) {
      const iso = format(day, "yyyy-MM-dd");
      const matching = filteredEvents.filter(
        (ev) => ev.start_date <= iso && ev.end_date_inclusive >= iso
      );
      if (matching.length > 0) {
        map.set(iso, matching);
      }
    }
    return map;
  }, [daysInView, filteredEvents]);

  function handleNavigate(direction: "prev" | "next" | "today") {
    if (direction === "today") {
      const now = new Date();
      setAnchorDate(now);
      setSelectedDayIso(format(now, "yyyy-MM-dd"));
      return;
    }

    const nextDate =
      view === "month"
        ? direction === "prev"
          ? subMonths(anchorDate, 1)
          : addMonths(anchorDate, 1)
        : view === "week"
          ? direction === "prev"
            ? subWeeks(anchorDate, 1)
            : addWeeks(anchorDate, 1)
          : direction === "prev"
            ? subDays(anchorDate, 1)
            : addDays(anchorDate, 1);

    setAnchorDate(nextDate);
    setSelectedDayIso(format(nextDate, "yyyy-MM-dd"));
  }

  const periodHeading = useMemo(() => {
    if (view === "month") {
      return format(anchorDate, "MMMM yyyy");
    }
    if (view === "week") {
      return `${format(visibleWindow.start, "dd MMM")} – ${format(
        visibleWindow.end,
        "dd MMM yyyy"
      )}`;
    }
    return format(anchorDate, "EEEE, dd MMM yyyy");
  }, [anchorDate, view, visibleWindow.start, visibleWindow.end]);

  const ownVehicleIdSet = useMemo(
    () => new Set(context.vehicles.filter((v) => v.is_own).map((v) => v.id)),
    [context.vehicles]
  );

  const selectedDayEvents = eventsByDay.get(selectedDayIso) ?? [];

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Date navigation */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-md border border-border bg-card">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-r-none"
                  aria-label="Previous period"
                  onClick={() => handleNavigate("prev")}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-9 rounded-none border-x border-border px-3"
                  onClick={() => handleNavigate("today")}
                >
                  Today
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-l-none"
                  aria-label="Next period"
                  onClick={() => handleNavigate("next")}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <h2 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
                {periodHeading}
              </h2>
            </div>

            {/* View mode + refresh */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex rounded-md border border-border bg-secondary/60 p-0.5"
                role="tablist"
                aria-label="Calendar view mode"
              >
                {(["month", "week", "day"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={view === mode}
                    onClick={() => setView(mode)}
                    className={cn(
                      "rounded px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer",
                      view === mode
                        ? "bg-card text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() =>
                  void refreshEvents(
                    visibleWindow.startIso,
                    visibleWindow.endIso,
                    selectedLotId
                  )
                }
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", loading && "animate-spin")}
                />
                Refresh
              </Button>
            </div>
          </div>

          {/* Filters */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {!lockedLotId ? (
              <div className="space-y-1">
                <label
                  htmlFor="calendar-lot-filter"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Lot Scope
                </label>
                <Select
                  value={selectedLotId}
                  onValueChange={(val) => setSelectedLotId(val)}
                >
                  <SelectTrigger id="calendar-lot-filter">
                    <SelectValue placeholder="All lots & my vehicles" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">
                      All Permitted Lots &amp; My Vehicles
                    </SelectItem>
                    {context.activeLots.map((lot) => (
                      <SelectItem key={lot.id} value={lot.id}>
                        {lot.name} ({lot.role === "MANAGER" ? "Manager" : "Owner"})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            <div className="space-y-1">
              <label
                htmlFor="calendar-vehicle-filter"
                className="text-xs font-medium text-muted-foreground"
              >
                Vehicle Filter
              </label>
              <Select
                value={effectiveVehicleFilter}
                onValueChange={(val) => setSelectedVehicleId(val)}
              >
                <SelectTrigger id="calendar-vehicle-filter">
                  <SelectValue placeholder="All visible vehicles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Visible Vehicles</SelectItem>
                  {vehicleOptions.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.registration_number} · {v.vehicle_type}
                      {!v.is_active ? " (Archived)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button
                type="button"
                variant={showCancelled ? "secondary" : "outline"}
                size="sm"
                className="h-10 w-full justify-center sm:w-auto"
                onClick={() => setShowCancelled((prev) => !prev)}
              >
                {showCancelled
                  ? "Showing Cancelled Entries"
                  : "Show Cancelled Entries"}
              </Button>
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
            {(
              [
                "LOT_BOOKING",
                "INDEPENDENT_BOOKING",
                "OWNER_BLOCK",
                "SHARED_RESERVATION",
                ...(showCancelled ? (["CANCELLED"] as const) : []),
              ] as CalendarEventKind[]
            ).map((kind) => (
              <span key={kind} className="inline-flex items-center gap-1.5">
                <span
                  className={cn(
                    "h-2.5 w-2.5 rounded-full",
                    EVENT_STYLES[kind].dotClass
                  )}
                />
                <span>{EVENT_STYLES[kind].label}</span>
              </span>
            ))}
          </div>
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {loading ? (
        <Skeleton className="h-[460px] w-full rounded-xl" />
      ) : view === "month" ? (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="grid grid-cols-7 border-b border-border bg-secondary/50 text-center text-xs font-semibold text-muted-foreground">
              {WEEKDAY_LABELS.map((dayName) => (
                <div key={dayName} className="py-2.5">
                  {dayName}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-border">
              {daysInView.map((day) => {
                const iso = format(day, "yyyy-MM-dd");
                const isToday = iso === todayIso;
                const inCurrentMonth = isSameMonth(day, anchorDate);
                const isSelected = iso === selectedDayIso;
                const dayEvents = eventsByDay.get(iso) ?? [];

                return (
                  <div
                    key={iso}
                    onClick={() => setSelectedDayIso(iso)}
                    className={cn(
                      "min-h-[76px] p-1.5 transition-colors sm:min-h-[116px] sm:p-2 cursor-pointer",
                      !inCurrentMonth && "bg-secondary/30 text-muted-foreground",
                      isSelected && "bg-accent/40"
                    )}
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span
                        className={cn(
                          "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium",
                          isToday
                            ? "bg-primary font-semibold text-primary-foreground"
                            : inCurrentMonth
                              ? "text-foreground"
                              : "text-muted-foreground"
                        )}
                      >
                        {format(day, "d")}
                      </span>
                      {dayEvents.length > 0 ? (
                        <span className="text-[10px] font-medium text-muted-foreground sm:hidden">
                          {dayEvents.length}
                        </span>
                      ) : null}
                    </div>

                    {/* Mobile dots */}
                    {dayEvents.length > 0 ? (
                      <div className="mt-1 flex flex-wrap gap-1 sm:hidden">
                        {dayEvents.slice(0, 4).map((ev) => (
                          <span
                            key={ev.id}
                            className={cn(
                              "h-2 w-2 rounded-full",
                              EVENT_STYLES[ev.kind].dotClass
                            )}
                          />
                        ))}
                      </div>
                    ) : null}

                    {/* Desktop/tablet event pills */}
                    <div className="hidden space-y-1 sm:block">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEvent(ev);
                          }}
                          className={cn(
                            "block w-full truncate rounded border px-1.5 py-0.5 text-left text-[11px] font-medium transition-colors cursor-pointer",
                            EVENT_STYLES[ev.kind].pillClass
                          )}
                          title={`${ev.vehicle_label} — ${EVENT_STYLES[ev.kind].label}`}
                        >
                          {ev.vehicle_label}
                        </button>
                      ))}
                      {dayEvents.length > 3 ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setAnchorDate(day);
                            setSelectedDayIso(iso);
                            setView("day");
                          }}
                          className="w-full px-1 text-left text-[11px] font-medium text-primary hover:underline cursor-pointer"
                        >
                          +{dayEvents.length - 3} more
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected-day agenda (especially helpful on mobile) */}
          <Card>
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  Schedule for {format(parseISO(selectedDayIso), "EEEE, dd MMM yyyy")}
                </h3>
                <Badge variant="outline">
                  {selectedDayEvents.length}{" "}
                  {selectedDayEvents.length === 1 ? "entry" : "entries"}
                </Badge>
              </div>

              {selectedDayEvents.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No reservations recorded for this date under your current
                  filters.
                </p>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {selectedDayEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className={cn(
                        "flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors cursor-pointer",
                        EVENT_STYLES[ev.kind].pillClass
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold">
                          {ev.vehicle_label}
                        </span>
                        <span className="shrink-0 text-[11px]">
                          {EVENT_STYLES[ev.kind].label}
                        </span>
                      </div>
                      <span className="text-xs opacity-80">
                        {formatInclusiveDateRange(
                          ev.start_date,
                          ev.end_date_inclusive
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : view === "week" ? (
        <div className="grid gap-3 md:grid-cols-7">
          {daysInView.map((day) => {
            const iso = format(day, "yyyy-MM-dd");
            const isToday = iso === todayIso;
            const dayEvents = eventsByDay.get(iso) ?? [];

            return (
              <Card
                key={iso}
                className={cn(isToday && "border-primary ring-1 ring-primary/30")}
              >
                <CardContent className="space-y-2.5 p-3">
                  <div className="flex items-center justify-between border-b border-border pb-2 md:flex-col md:items-start md:gap-0.5">
                    <span className="text-xs font-medium uppercase text-muted-foreground">
                      {format(day, "EEE")}
                    </span>
                    <span
                      className={cn(
                        "text-sm font-semibold",
                        isToday ? "text-primary" : "text-foreground"
                      )}
                    >
                      {format(day, "dd MMM")}
                    </span>
                  </div>

                  {dayEvents.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Available</p>
                  ) : (
                    <div className="space-y-1.5">
                      {dayEvents.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => setSelectedEvent(ev)}
                          className={cn(
                            "block w-full rounded-md border px-2 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer",
                            EVENT_STYLES[ev.kind].pillClass
                          )}
                        >
                          <p className="truncate font-semibold">
                            {ev.vehicle_label}
                          </p>
                          <p className="truncate text-[10px] opacity-80">
                            {EVENT_STYLES[ev.kind].label}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        /* Day View */
        <Card>
          <CardContent className="p-5">
            {(eventsByDay.get(visibleWindow.startIso) ?? []).length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="h-5 w-5" />}
                title="No reservations on this date"
                description={`All visible vehicles under your current filters have no reservations on ${format(
                  anchorDate,
                  "dd MMM yyyy"
                )}.`}
              />
            ) : (
              <div className="space-y-3">
                {(eventsByDay.get(visibleWindow.startIso) ?? []).map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setSelectedEvent(ev)}
                    className={cn(
                      "flex w-full flex-col gap-2 rounded-xl border p-4 text-left transition-colors sm:flex-row sm:items-center sm:justify-between cursor-pointer",
                      EVENT_STYLES[ev.kind].pillClass
                    )}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold">
                          {ev.vehicle_label}
                        </span>
                        {ev.vehicle_type ? (
                          <span className="text-xs opacity-80">
                            · {ev.vehicle_type}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs opacity-85">
                        {formatInclusiveDateRange(
                          ev.start_date,
                          ev.end_date_inclusive
                        )}
                        {ev.lot_name ? ` · ${ev.lot_name}` : ""}
                      </p>
                    </div>
                    <Badge variant={EVENT_STYLES[ev.kind].badgeVariant}>
                      {EVENT_STYLES[ev.kind].label}
                    </Badge>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Event Details Dialog */}
      <Dialog
        open={Boolean(selectedEvent)}
        onOpenChange={(open) => {
          if (!open) setSelectedEvent(null);
        }}
      >
        <DialogContent>
          {selectedEvent ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <Badge variant={EVENT_STYLES[selectedEvent.kind].badgeVariant}>
                    {selectedEvent.kind === "OWNER_BLOCK" ? (
                      <Lock className="mr-1 h-3 w-3" />
                    ) : null}
                    {EVENT_STYLES[selectedEvent.kind].label}
                  </Badge>
                  <StatusBadge status={selectedEvent.status} />
                </div>
                <DialogTitle className="pt-1">
                  {selectedEvent.vehicle_label}
                </DialogTitle>
                <DialogDescription>
                  {formatInclusiveDateRange(
                    selectedEvent.start_date,
                    selectedEvent.end_date_inclusive
                  )}{" "}
                  (
                  {differenceInCalendarDays(
                    parseISO(selectedEvent.end_date_inclusive),
                    parseISO(selectedEvent.start_date)
                  ) + 1}{" "}
                  {selectedEvent.start_date === selectedEvent.end_date_inclusive
                    ? "day"
                    : "days"}
                  )
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 text-sm">
                {selectedEvent.vehicle_type ? (
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <Car className="h-4 w-4" />
                    <span>{selectedEvent.vehicle_type}</span>
                  </p>
                ) : null}

                {selectedEvent.lot_name ? (
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <Building2 className="h-4 w-4" />
                    <span>{selectedEvent.lot_name}</span>
                  </p>
                ) : null}

                {selectedEvent.is_own_booking ? (
                  <>
                    {selectedEvent.customer_name ||
                    selectedEvent.customer_phone ? (
                      <div className="space-y-1.5 rounded-lg bg-secondary/60 p-3 text-xs">
                        {selectedEvent.customer_name ? (
                          <p className="flex items-center gap-2 font-medium text-foreground">
                            <User className="h-3.5 w-3.5 text-muted-foreground" />
                            {selectedEvent.customer_name}
                          </p>
                        ) : null}
                        {selectedEvent.customer_phone ? (
                          <p className="flex items-center gap-2 text-muted-foreground">
                            <Phone className="h-3.5 w-3.5" />
                            {selectedEvent.customer_phone}
                          </p>
                        ) : null}
                      </div>
                    ) : null}

                    {selectedEvent.notes ? (
                      <div className="rounded-lg border border-border p-3 text-xs text-muted-foreground">
                        <p className="mb-1 font-medium text-foreground">Notes</p>
                        <p className="whitespace-pre-wrap">
                          {selectedEvent.notes}
                        </p>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <div className="flex items-start gap-2 rounded-lg border border-border bg-secondary/40 p-3 text-xs text-muted-foreground">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <p>
                      This vehicle is reserved during these dates. Customer and
                      booking details remain private to the booking creator.
                    </p>
                  </div>
                )}
              </div>

              <DialogFooter>
                {ownVehicleIdSet.has(selectedEvent.vehicle_id) ? (
                  <Button asChild variant="outline" size="sm">
                    <Link href={ROUTES.vehicleDetail(selectedEvent.vehicle_id)}>
                      View Vehicle
                    </Link>
                  </Button>
                ) : null}
                {selectedEvent.is_own_booking ? (
                  <Button asChild size="sm">
                    <Link href={ROUTES.bookings}>Manage Bookings</Link>
                  </Button>
                ) : null}
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
