"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Archive,
  CalendarDays,
  CalendarPlus,
  Lock,
  Pencil,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import type { ActiveLotOption, VehicleWithLots } from "@/types/app.types";
import { ArchiveVehicleDialog } from "./archive-vehicle-dialog";
import { SubmitToLotDialog } from "./submit-to-lot-dialog";

interface VehicleDetailActionsProps {
  vehicle: VehicleWithLots;
  activeLots: ActiveLotOption[];
}

export function VehicleDetailActions({
  vehicle,
  activeLots,
}: VehicleDetailActionsProps) {
  const [submitOpen, setSubmitOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);

  if (!vehicle.is_active) {
    return null;
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild size="sm">
          <Link href={`${ROUTES.bookingNew}?vehicleId=${vehicle.id}`}>
            <CalendarPlus className="h-4 w-4" />
            Book Independently
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={ROUTES.vehicleBlock(vehicle.id)}>
            <Lock className="h-4 w-4" />
            Block Dates
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={`${ROUTES.calendar}?vehicleId=${vehicle.id}`}>
            <CalendarDays className="h-4 w-4" />
            View Calendar
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={ROUTES.vehicleEdit(vehicle.id)}>
            <Pencil className="h-4 w-4" />
            Edit Vehicle
          </Link>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setSubmitOpen(true)}
        >
          <Send className="h-4 w-4" />
          Submit to Lot
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={() => setArchiveOpen(true)}
        >
          <Archive className="h-4 w-4" />
          Archive
        </Button>
      </div>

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
  );
}
