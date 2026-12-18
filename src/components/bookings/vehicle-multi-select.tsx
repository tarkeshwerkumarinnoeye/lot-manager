"use client";

import { CheckCircle2, Ban, User, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import type { SelectableLotVehicle } from "@/types/app.types";

interface VehicleMultiSelectProps {
  vehicles: SelectableLotVehicle[];
  unavailableVehicleIds: Set<string>;
  selectedVehicleIds: string[];
  loadingAvailability: boolean;
  disabled?: boolean;
  onChange: (nextSelectedIds: string[]) => void;
}

export function VehicleMultiSelect({
  vehicles,
  unavailableVehicleIds,
  selectedVehicleIds,
  loadingAvailability,
  disabled = false,
  onChange,
}: VehicleMultiSelectProps) {
  function toggleVehicle(vehicleId: string) {
    if (disabled || unavailableVehicleIds.has(vehicleId)) {
      return;
    }

    if (selectedVehicleIds.includes(vehicleId)) {
      onChange(selectedVehicleIds.filter((id) => id !== vehicleId));
    } else {
      onChange([...selectedVehicleIds, vehicleId]);
    }
  }

  if (loadingAvailability) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: Math.min(4, Math.max(2, vehicles.length)) }).map(
          (_, idx) => (
            <Skeleton key={idx} className="h-24 w-full rounded-xl" />
          )
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {vehicles.map((vehicle) => {
        const isUnavailable = unavailableVehicleIds.has(vehicle.id);
        const isSelected =
          !isUnavailable && selectedVehicleIds.includes(vehicle.id);
        const makeModel = [vehicle.make, vehicle.model].filter(Boolean).join(" ");

        return (
          <button
            key={vehicle.id}
            type="button"
            disabled={disabled || isUnavailable}
            aria-pressed={isSelected}
            onClick={() => toggleVehicle(vehicle.id)}
            className={cn(
              "flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isUnavailable
                ? "cursor-not-allowed border-border bg-secondary/50 opacity-65"
                : isSelected
                  ? "cursor-pointer border-primary bg-accent/60 ring-1 ring-primary"
                  : "cursor-pointer border-border bg-card hover:border-slate-300 hover:bg-secondary/30"
            )}
          >
            <div className="flex w-full items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {vehicle.registration_number}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {vehicle.vehicle_type}
                  {makeModel ? ` · ${makeModel}` : ""}
                </p>
              </div>

              {isUnavailable ? (
                <Badge variant="destructive" className="shrink-0 gap-1">
                  <Ban className="h-3 w-3" />
                  Unavailable
                </Badge>
              ) : isSelected ? (
                <Badge variant="default" className="shrink-0 gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Selected
                </Badge>
              ) : (
                <Badge variant="success" className="shrink-0">
                  Available
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {vehicle.owner_name ? (
                <span className="inline-flex items-center gap-1 font-medium text-foreground">
                  <User className="h-3 w-3 text-muted-foreground" />
                  {vehicle.owner_name}
                </span>
              ) : null}
              {vehicle.color ? <span>{vehicle.color}</span> : null}
              {vehicle.seat_count !== null ? (
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {vehicle.seat_count} seats
                </span>
              ) : null}
              {isUnavailable ? (
                <span className="text-red-700">
                  Reserved on overlapping dates
                </span>
              ) : null}
            </div>
          </button>
        );
      })}
    </div>
  );
}
