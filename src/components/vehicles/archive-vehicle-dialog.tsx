"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { archiveVehicle } from "@/services/vehicle.service";

interface ArchiveVehicleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicleId: string;
  registrationNumber: string;
}

export function ArchiveVehicleDialog({
  open,
  onOpenChange,
  vehicleId,
  registrationNumber,
}: ArchiveVehicleDialogProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    if (!loading) {
      setError(null);
      onOpenChange(nextOpen);
    }
  }

  async function handleConfirm() {
    setLoading(true);
    setError(null);

    const result = await archiveVehicle(vehicleId);
    if (!result.ok) {
      setError(result.error ?? "Unable to archive this vehicle.");
      setLoading(false);
      return;
    }

    toast.success(`${registrationNumber} has been archived`);
    setLoading(false);
    onOpenChange(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Are you sure you want to archive this vehicle?</DialogTitle>
          <DialogDescription>
            Archiving <strong>{registrationNumber}</strong> preserves all
            historical data while removing it from active scheduling.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-sm text-muted-foreground">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Archived vehicles cannot be used for new bookings.</li>
            <li>Existing booking and lot history is retained.</li>
            <li>
              Active reservations must be cancelled or completed before archival.
            </li>
          </ul>

          {error ? (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={loading}
            onClick={handleConfirm}
          >
            {loading ? "Archiving..." : "Archive Vehicle"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
