"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Archive,
  Building2,
  CalendarDays,
  Eye,
  Palette,
  Pencil,
  Send,
  Users,
} from "lucide-react";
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
import type { ActiveLotOption, VehicleWithLots } from "@/types/app.types";
import { ArchiveVehicleDialog } from "./archive-vehicle-dialog";
import { SubmitToLotDialog } from "./submit-to-lot-dialog";

interface VehicleCardProps {
  vehicle: VehicleWithLots;
  activeLots: ActiveLotOption[];
}

export function VehicleCard({ vehicle, activeLots }: VehicleCardProps) {
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);

  const makeModel = [vehicle.make, vehicle.model].filter(Boolean).join(" ");
  const visibleAssociations = vehicle.lot_associations.filter(
    (a) => a.status === "APPROVED" || a.status === "PENDING"
  );

  return (
    <>
      <Card className={!vehicle.is_active ? "opacity-85" : undefined}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-1">
              <Link
                href={ROUTES.vehicleDetail(vehicle.id)}
                className="block truncate text-base font-semibold tracking-tight text-foreground hover:text-primary"
              >
                {vehicle.registration_number}
              </Link>
              <p className="truncate text-sm text-muted-foreground">
                {vehicle.vehicle_type}
                {makeModel ? ` · ${makeModel}` : ""}
              </p>
            </div>
            <StatusBadge status={vehicle.is_active ? "ACTIVE" : "ARCHIVED"} />
          </div>
        </CardHeader>

        <CardContent className="space-y-3 pb-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            {vehicle.color ? (
              <span className="inline-flex items-center gap-1.5">
                <Palette className="h-3.5 w-3.5" />
                {vehicle.color}
              </span>
            ) : null}
            {vehicle.seat_count !== null ? (
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                {vehicle.seat_count}{" "}
                {vehicle.seat_count === 1 ? "seat" : "seats"}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" />
              {visibleAssociations.length}{" "}
              {visibleAssociations.length === 1 ? "lot" : "lots"}
            </span>
          </div>

          {visibleAssociations.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {visibleAssociations.slice(0, 3).map((assoc) => (
                <Badge
                  key={assoc.id}
                  variant={assoc.status === "APPROVED" ? "success" : "warning"}
                  className="max-w-full truncate"
                >
                  {assoc.lot_name} ·{" "}
                  {assoc.status === "APPROVED" ? "Approved" : "Pending"}
                </Badge>
              ))}
              {visibleAssociations.length > 3 ? (
                <Badge variant="outline">
                  +{visibleAssociations.length - 3} more
                </Badge>
              ) : null}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Not submitted to any lot yet
            </p>
          )}
        </CardContent>

        <CardFooter className="flex flex-wrap gap-2 border-t border-border pt-4">
          <Button asChild variant="outline" size="sm">
            <Link href={ROUTES.vehicleDetail(vehicle.id)}>
              <Eye className="h-3.5 w-3.5" />
              Details
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`${ROUTES.calendar}?vehicleId=${vehicle.id}`}>
              <CalendarDays className="h-3.5 w-3.5" />
              Calendar
            </Link>
          </Button>

          {vehicle.is_active ? (
            <>
              <Button asChild variant="outline" size="sm">
                <Link href={ROUTES.vehicleEdit(vehicle.id)}>
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSubmitOpen(true)}
              >
                <Send className="h-3.5 w-3.5" />
                Submit to Lot
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-destructive hover:bg-red-50 hover:text-destructive"
                onClick={() => setArchiveOpen(true)}
              >
                <Archive className="h-3.5 w-3.5" />
                Archive
              </Button>
            </>
          ) : null}
        </CardFooter>
      </Card>

      {vehicle.is_active ? (
        <>
          <SubmitToLotDialog
            open={submitOpen}
            onOpenChange={setSubmitOpen}
            vehicleId={vehicle.id}
            registrationNumber={vehicle.registration_number}
            activeLots={activeLots}
            existingAssociations={vehicle.lot_associations}
          />
          <ArchiveVehicleDialog
            open={archiveOpen}
            onOpenChange={setArchiveOpen}
            vehicleId={vehicle.id}
            registrationNumber={vehicle.registration_number}
          />
        </>
      ) : null}
    </>
  );
}
