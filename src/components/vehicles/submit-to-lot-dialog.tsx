"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Building2, Loader2 } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { submitVehicleToLot } from "@/services/vehicle.service";
import type { ActiveLotOption, VehicleLotAssociation } from "@/types/app.types";

interface SubmitToLotDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicleId: string;
  registrationNumber: string;
  activeLots: ActiveLotOption[];
  existingAssociations: VehicleLotAssociation[];
}

export function SubmitToLotDialog({
  open,
  onOpenChange,
  vehicleId,
  registrationNumber,
  activeLots,
  existingAssociations,
}: SubmitToLotDialogProps) {
  const router = useRouter();
  const [selectedLotId, setSelectedLotId] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const blockedLotIds = new Set(
    existingAssociations
      .filter((a) => a.status === "PENDING" || a.status === "APPROVED")
      .map((a) => a.lot_id)
  );

  const eligibleLots = activeLots.filter((lot) => !blockedLotIds.has(lot.id));

  function handleOpenChange(nextOpen: boolean) {
    if (!submitting) {
      setError(null);
      if (!nextOpen) {
        setSelectedLotId("");
      }
      onOpenChange(nextOpen);
    }
  }

  async function handleSubmit() {
    if (!selectedLotId) {
      setError("Please select a lot to submit this vehicle to.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const result = await submitVehicleToLot(selectedLotId, vehicleId);
    if (!result.ok) {
      setError(result.error ?? "Unable to submit vehicle to the selected lot.");
      setSubmitting(false);
      return;
    }

    toast.success(`Submitted ${registrationNumber} for lot approval`);
    setSubmitting(false);
    setSelectedLotId("");
    onOpenChange(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Submit Vehicle to Lot</DialogTitle>
          <DialogDescription>
            Submit <strong>{registrationNumber}</strong> for manager approval in
            one of your active lots.
          </DialogDescription>
        </DialogHeader>

        {eligibleLots.length === 0 ? (
          <div className="flex flex-col items-center rounded-lg border border-dashed border-border bg-secondary/40 px-4 py-6 text-center">
            <Building2 className="mb-2 h-6 w-6 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              {activeLots.length === 0
                ? "No active lot memberships yet"
                : "Already submitted to all your active lots"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {activeLots.length === 0
                ? "Once you join or create a lot in Phase 3, you can submit this vehicle here for approval."
                : "This vehicle already has a pending or approved association in every lot you belong to."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {error ? (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="submit-lot-select">Select Lot</Label>
              <Select
                value={selectedLotId}
                onValueChange={setSelectedLotId}
                disabled={submitting}
              >
                <SelectTrigger id="submit-lot-select">
                  <SelectValue placeholder="Choose an active lot" />
                </SelectTrigger>
                <SelectContent>
                  {eligibleLots.map((lot) => (
                    <SelectItem key={lot.id} value={lot.id}>
                      {lot.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => handleOpenChange(false)}
          >
            {eligibleLots.length === 0 ? "Close" : "Cancel"}
          </Button>
          {eligibleLots.length > 0 ? (
            <Button
              type="button"
              disabled={submitting || !selectedLotId}
              onClick={handleSubmit}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit for Approval"
              )}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
