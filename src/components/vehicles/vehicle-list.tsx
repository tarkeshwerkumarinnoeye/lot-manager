"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Car, Plus, Search } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ROUTES } from "@/lib/constants/routes";
import type { ActiveLotOption, VehicleWithLots } from "@/types/app.types";
import { VehicleCard } from "./vehicle-card";

type VehicleFilter = "active" | "archived" | "all";

interface VehicleListProps {
  vehicles: VehicleWithLots[];
  activeLots: ActiveLotOption[];
}

export function VehicleList({ vehicles, activeLots }: VehicleListProps) {
  const [filter, setFilter] = useState<VehicleFilter>("active");
  const [search, setSearch] = useState("");

  const activeCount = useMemo(
    () => vehicles.filter((v) => v.is_active).length,
    [vehicles]
  );
  const archivedCount = vehicles.length - activeCount;

  const filteredVehicles = useMemo(() => {
    const query = search.trim().toLowerCase();

    return vehicles.filter((vehicle) => {
      if (filter === "active" && !vehicle.is_active) return false;
      if (filter === "archived" && vehicle.is_active) return false;

      if (!query) return true;

      const haystack = [
        vehicle.registration_number,
        vehicle.registration_number_normalized ?? "",
        vehicle.vehicle_type,
        vehicle.make ?? "",
        vehicle.model ?? "",
        vehicle.color ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [vehicles, filter, search]);

  if (vehicles.length === 0) {
    return (
      <EmptyState
        icon={<Car className="h-5 w-5" />}
        title="No vehicles registered yet"
        description="Add your first vehicle to manage its details, submit it to lots, and track its availability."
        action={
          <Button asChild>
            <Link href={ROUTES.vehicleNew}>
              <Plus className="h-4 w-4" />
              Add Vehicle
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter vehicles by status">
          <Button
            type="button"
            size="sm"
            variant={filter === "active" ? "default" : "outline"}
            onClick={() => setFilter("active")}
          >
            Active ({activeCount})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={filter === "archived" ? "default" : "outline"}
            onClick={() => setFilter("archived")}
          >
            Archived ({archivedCount})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={filter === "all" ? "default" : "outline"}
            onClick={() => setFilter("all")}
          >
            All ({vehicles.length})
          </Button>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search registration, make, model..."
            className="pl-9"
            aria-label="Search vehicles"
          />
        </div>
      </div>

      {filteredVehicles.length === 0 ? (
        <EmptyState
          icon={<Car className="h-5 w-5" />}
          title="No matching vehicles"
          description={
            search.trim()
              ? "Try a different search term or switch status filters."
              : filter === "archived"
                ? "You do not have any archived vehicles."
                : "You do not have any active vehicles. Add a vehicle or check archived records."
          }
          action={
            search.trim() ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSearch("")}
              >
                Clear search
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredVehicles.map((vehicle) => (
            <VehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              activeLots={activeLots}
            />
          ))}
        </div>
      )}
    </div>
  );
}
