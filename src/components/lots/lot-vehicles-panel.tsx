"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import {
  AlertCircle,
  Car,
  Check,
  Loader2,
  Phone,
  Plus,
  Send,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmationDialog } from "@/components/common/confirmation-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { StatusBadge } from "@/components/common/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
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
import { ROUTES } from "@/lib/constants/routes";
import { reviewLotVehicle } from "@/services/lot.service";
import { submitVehicleToLot } from "@/services/vehicle.service";
import type {
  LotVehicleItem,
  SubmittableVehicleOption,
} from "@/types/app.types";

type VehicleTabFilter = "all" | "PENDING" | "APPROVED" | "OTHER";

interface LotVehiclesPanelProps {
  lotId: string;
  isManager: boolean;
  lotVehicles: LotVehicleItem[];
  ownActiveVehicles: SubmittableVehicleOption[];
}

export function LotVehiclesPanel({
  lotId,
  isManager,
  lotVehicles,
  ownActiveVehicles,
}: LotVehiclesPanelProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<VehicleTabFilter>("all");
  const [submitOpen, setSubmitOpen] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<LotVehicleItem | null>(null);
  const [rejecting, setRejecting] = useState(false);

  const blockedVehicleIds = useMemo(
    () =>
      new Set(
        lotVehicles
          .filter((lv) => lv.status === "PENDING" || lv.status === "APPROVED")
          .map((lv) => lv.vehicle_id)
      ),
    [lotVehicles]
  );

  const eligibleOwnVehicles = useMemo(
    () => ownActiveVehicles.filter((v) => !blockedVehicleIds.has(v.id)),
    [ownActiveVehicles, blockedVehicleIds]
  );

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let other = 0;
    for (const item of lotVehicles) {
      if (item.status === "PENDING") pending += 1;
      else if (item.status === "APPROVED") approved += 1;
      else other += 1;
    }
    return { all: lotVehicles.length, pending, approved, other };
  }, [lotVehicles]);

  const filteredItems = useMemo(() => {
    if (filter === "all") return lotVehicles;
    if (filter === "OTHER") {
      return lotVehicles.filter(
        (lv) => lv.status === "REJECTED" || lv.status === "REMOVED"
      );
    }
    return lotVehicles.filter((lv) => lv.status === filter);
  }, [lotVehicles, filter]);

  async function handleSubmitVehicle() {
    if (!selectedVehicleId) {
      setSubmitError("Please select one of your active vehicles.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    const result = await submitVehicleToLot(lotId, selectedVehicleId);
    if (!result.ok) {
      setSubmitError(result.error ?? "Unable to submit vehicle.");
      setSubmitting(false);
      return;
    }

    toast.success("Vehicle submitted for lot approval");
    setSubmitting(false);
    setSelectedVehicleId("");
    setSubmitOpen(false);
    router.refresh();
  }

  async function handleApprove(item: LotVehicleItem) {
    setApprovingId(item.id);
    const result = await reviewLotVehicle(item.id, true);
    setApprovingId(null);

    if (!result.ok) {
      toast.error(result.error ?? "Unable to approve vehicle.");
      return;
    }

    toast.success("Vehicle approved for this lot");
    router.refresh();
  }

  async function handleConfirmReject() {
    if (!rejectTarget) return;
    setRejecting(true);
    const result = await reviewLotVehicle(rejectTarget.id, false);
    setRejecting(false);

    if (!result.ok) {
      toast.error(result.error ?? "Unable to reject vehicle.");
      return;
    }

    toast.success("Vehicle submission rejected");
    setRejectTarget(null);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Filter lot vehicles by approval status"
        >
          <Button
            type="button"
            size="sm"
            variant={filter === "all" ? "default" : "outline"}
            onClick={() => setFilter("all")}
          >
            All ({counts.all})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={filter === "PENDING" ? "default" : "outline"}
            onClick={() => setFilter("PENDING")}
          >
            Pending ({counts.pending})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={filter === "APPROVED" ? "default" : "outline"}
            onClick={() => setFilter("APPROVED")}
          >
            Approved ({counts.approved})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={filter === "OTHER" ? "default" : "outline"}
            onClick={() => setFilter("OTHER")}
          >
            Rejected / Removed ({counts.other})
          </Button>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={() => {
            setSubmitError(null);
            setSubmitOpen(true);
          }}
        >
          <Send className="h-4 w-4" />
          Submit My Vehicle
        </Button>
      </div>

      {filteredItems.length === 0 ? (
        <EmptyState
          icon={<Car className="h-5 w-5" />}
          title={
            lotVehicles.length === 0
              ? "No vehicles in this lot yet"
              : "No vehicles match this filter"
          }
          description={
            lotVehicles.length === 0
              ? "Submit one of your active vehicles to request approval for this lot."
              : "Switch status filters to view other vehicle submissions."
          }
          action={
            lotVehicles.length === 0 ? (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setSubmitError(null);
                  setSubmitOpen(true);
                }}
              >
                <Send className="h-4 w-4" />
                Submit My Vehicle
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredItems.map((item) => {
            const makeModel = item.vehicle
              ? [item.vehicle.make, item.vehicle.model].filter(Boolean).join(" ")
              : "";
            const ownerName = item.owner_profile?.full_name?.trim() || null;
            const ownerPhone = item.owner_profile?.phone?.trim() || null;
            const showOwnerRow = Boolean(ownerName || ownerPhone || isManager);
            const displayOwner = item.is_own_vehicle
              ? ownerName
                ? `${ownerName} (You)`
                : "You"
              : ownerName || `Owner #${item.submitted_by.slice(0, 8)}`;
            const isApproving = approvingId === item.id;

            return (
              <Card key={item.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-base font-semibold text-foreground">
                        {item.vehicle
                          ? item.vehicle.registration_number
                          : `Vehicle #${item.vehicle_id.slice(0, 8)}`}
                      </p>
                      <p className="truncate text-sm text-muted-foreground">
                        {item.vehicle
                          ? `${item.vehicle.vehicle_type}${makeModel ? ` · ${makeModel}` : ""}`
                          : "Vehicle specs become visible once approved"}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <StatusBadge status={item.status} />
                      {item.vehicle && !item.vehicle.is_active ? (
                        <StatusBadge status="ARCHIVED" />
                      ) : null}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-2 pb-4 text-xs text-muted-foreground">
                  {showOwnerRow ? (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-secondary/40 px-2.5 py-1.5 text-foreground">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>Owner: {displayOwner}</span>
                      </span>
                      {ownerPhone ? (
                        <a
                          href={`tel:${ownerPhone.replace(/\s+/g, "")}`}
                          className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary hover:underline"
                        >
                          <Phone className="h-3 w-3" />
                          <span>{ownerPhone}</span>
                        </a>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2">
                    {item.is_own_vehicle ? (
                      <Badge variant="outline">Your Vehicle</Badge>
                    ) : null}
                    {item.vehicle?.color ? (
                      <span>Color: {item.vehicle.color}</span>
                    ) : null}
                    {item.vehicle?.seat_count ? (
                      <span>{item.vehicle.seat_count} seats</span>
                    ) : null}
                  </div>
                  <p>
                    Submitted{" "}
                    {format(parseISO(item.submitted_at), "dd MMM yyyy, HH:mm")}
                    {item.reviewed_at
                      ? ` · Reviewed ${format(parseISO(item.reviewed_at), "dd MMM yyyy")}`
                      : ""}
                  </p>
                </CardContent>

                {(isManager && item.status === "PENDING") || item.is_own_vehicle ? (
                  <CardFooter className="flex flex-wrap gap-2 border-t border-border pt-4">
                    {isManager && item.status === "PENDING" ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          disabled={isApproving || rejecting}
                          onClick={() => handleApprove(item)}
                        >
                          {isApproving ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          Approve
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isApproving || rejecting}
                          className="text-destructive hover:bg-red-50 hover:text-destructive"
                          onClick={() => setRejectTarget(item)}
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </Button>
                      </>
                    ) : null}

                    {item.is_own_vehicle ? (
                      <Button asChild variant="outline" size="sm">
                        <Link href={ROUTES.vehicleDetail(item.vehicle_id)}>
                          View My Vehicle
                        </Link>
                      </Button>
                    ) : null}
                  </CardFooter>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={submitOpen}
        onOpenChange={(nextOpen) => {
          if (!submitting) {
            setSubmitOpen(nextOpen);
            if (!nextOpen) {
              setSelectedVehicleId("");
              setSubmitError(null);
            }
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Vehicle to This Lot</DialogTitle>
            <DialogDescription>
              Select one of your active vehicles to submit for manager approval.
            </DialogDescription>
          </DialogHeader>

          {eligibleOwnVehicles.length === 0 ? (
            <div className="space-y-3 rounded-lg border border-dashed border-border bg-secondary/40 px-4 py-6 text-center">
              <Car className="mx-auto h-6 w-6 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">
                {ownActiveVehicles.length === 0
                  ? "No active vehicles registered"
                  : "All your active vehicles are already submitted"}
              </p>
              <p className="text-xs text-muted-foreground">
                {ownActiveVehicles.length === 0
                  ? "Register a vehicle first before submitting it to this lot."
                  : "Every active vehicle you own is already pending or approved in this lot."}
              </p>
              {ownActiveVehicles.length === 0 ? (
                <Button asChild size="sm">
                  <Link href={ROUTES.vehicleNew}>
                    <Plus className="h-4 w-4" />
                    Add Vehicle
                  </Link>
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="space-y-4">
              {submitError ? (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{submitError}</AlertDescription>
                </Alert>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="lot-vehicle-select">Select Vehicle</Label>
                <Select
                  value={selectedVehicleId}
                  onValueChange={setSelectedVehicleId}
                  disabled={submitting}
                >
                  <SelectTrigger id="lot-vehicle-select">
                    <SelectValue placeholder="Choose one of your active vehicles" />
                  </SelectTrigger>
                  <SelectContent>
                    {eligibleOwnVehicles.map((v) => {
                      const detail = [v.make, v.model].filter(Boolean).join(" ");
                      return (
                        <SelectItem key={v.id} value={v.id}>
                          {v.registration_number} · {v.vehicle_type}
                          {detail ? ` (${detail})` : ""}
                        </SelectItem>
                      );
                    })}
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
              onClick={() => setSubmitOpen(false)}
            >
              {eligibleOwnVehicles.length === 0 ? "Close" : "Cancel"}
            </Button>
            {eligibleOwnVehicles.length > 0 ? (
              <Button
                type="button"
                disabled={submitting || !selectedVehicleId}
                onClick={handleSubmitVehicle}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit Vehicle"
                )}
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={Boolean(rejectTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !rejecting) {
            setRejectTarget(null);
          }
        }}
        title="Reject vehicle submission?"
        description="The vehicle will not be approved for lot bookings. The owner can review the status and resubmit later if needed."
        confirmLabel="Reject Vehicle"
        destructive
        loading={rejecting}
        onConfirm={handleConfirmReject}
      />
    </div>
  );
}
