"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { AlertCircle, Car, Loader2, RefreshCw } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { EmptyState } from "@/components/common/empty-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ROUTES } from "@/lib/constants/routes";
import {
  lotBookingSchema,
  type LotBookingFormValues,
} from "@/lib/validations/booking";
import {
  createLotBooking,
  fetchLotAvailabilityConflicts,
} from "@/services/booking.service";
import type { SelectableLotVehicle } from "@/types/app.types";
import { VehicleMultiSelect } from "./vehicle-multi-select";

interface LotBookingFormProps {
  lotId: string;
  lotName: string;
  approvedVehicles: SelectableLotVehicle[];
}

export function LotBookingForm({
  lotId,
  lotName,
  approvedVehicles,
}: LotBookingFormProps) {
  const router = useRouter();
  const todayIso = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);

  const [unavailableVehicleIds, setUnavailableVehicleIds] = useState<
    Set<string>
  >(new Set());
  const [refreshKey, setRefreshKey] = useState(0);
  const [resolvedQueryKey, setResolvedQueryKey] = useState<string | null>(null);
  const [availabilityErrorState, setAvailabilityErrorState] = useState<{
    key: string;
    message: string;
  } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    control,
    setValue,
    getValues,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LotBookingFormValues>({
    resolver: zodResolver(lotBookingSchema),
    defaultValues: {
      startDate: todayIso,
      endDate: todayIso,
      vehicleIds: [],
      customerName: "",
      customerPhone: "",
      notes: "",
    },
  });

  const startDate = useWatch({ control, name: "startDate" });
  const endDate = useWatch({ control, name: "endDate" });
  const selectedVehicleIds = useWatch({ control, name: "vehicleIds" });

  const hasValidDateRange =
    Boolean(startDate && endDate && endDate >= startDate) &&
    approvedVehicles.length > 0;
  const queryKey = hasValidDateRange
    ? `${startDate}|${endDate}|${refreshKey}`
    : null;
  const loadingAvailability =
    queryKey !== null && resolvedQueryKey !== queryKey;
  const availabilityError =
    availabilityErrorState && availabilityErrorState.key === queryKey
      ? availabilityErrorState.message
      : null;

  useEffect(() => {
    if (!queryKey) {
      return;
    }

    let cancelled = false;

    void fetchLotAvailabilityConflicts(lotId, startDate, endDate).then(
      (res) => {
        if (cancelled) {
          return;
        }

        setResolvedQueryKey(queryKey);

        if (!res.ok) {
          setAvailabilityErrorState({
            key: queryKey,
            message:
              res.error ??
              "Could not check vehicle availability for these dates.",
          });
          return;
        }

        setAvailabilityErrorState(null);
        const nextUnavailable = new Set(res.conflicts.map((c) => c.vehicle_id));
        setUnavailableVehicleIds(nextUnavailable);

        // Preserve selections only when still available.
        const currentSelected = getValues("vehicleIds");
        const stillAvailable = currentSelected.filter(
          (id) => !nextUnavailable.has(id)
        );
        if (stillAvailable.length !== currentSelected.length) {
          setValue("vehicleIds", stillAvailable, { shouldValidate: true });
          toast.warning(
            "Some previously selected vehicles are unavailable for the updated dates and were deselected."
          );
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [queryKey, lotId, startDate, endDate, getValues, setValue]);

  async function onSubmit(values: LotBookingFormValues) {
    setServerError(null);

    const result = await createLotBooking({
      lotId,
      vehicleIds: values.vehicleIds,
      startDate: values.startDate,
      endDate: values.endDate,
      customerName: values.customerName,
      customerPhone: values.customerPhone,
      notes: values.notes,
    });

    if (!result.ok) {
      setServerError(result.error ?? "Unable to create lot booking.");
      if (result.isConflict) {
        setRefreshKey((k) => k + 1);
      }
      return;
    }

    toast.success("Lot booking created");
    router.push(ROUTES.lotBookings(lotId));
    router.refresh();
  }

  if (approvedVehicles.length === 0) {
    return (
      <EmptyState
        icon={<Car className="h-5 w-5" />}
        title="No approved active vehicles in this lot"
        description="Approve at least one active vehicle in this lot before creating a lot booking."
        action={
          <Button asChild size="sm">
            <Link href={ROUTES.lotVehicles(lotId)}>Review Lot Vehicles</Link>
          </Button>
        }
      />
    );
  }

  const availableCount = approvedVehicles.filter(
    (v) => !unavailableVehicleIds.has(v.id)
  ).length;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      {serverError ? (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Booking could not be completed</AlertTitle>
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>1. Booking Dates</CardTitle>
          <CardDescription>
            Choose inclusive start and end dates for {lotName}. Availability
            updates automatically across all lots.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="lot-booking-start">
              Start Date <span className="text-destructive">*</span>
            </Label>
            <Input
              id="lot-booking-start"
              type="date"
              aria-invalid={Boolean(errors.startDate)}
              {...register("startDate")}
            />
            {errors.startDate ? (
              <p className="text-xs text-destructive">
                {errors.startDate.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lot-booking-end">
              End Date <span className="text-destructive">*</span>
            </Label>
            <Input
              id="lot-booking-end"
              type="date"
              min={startDate || undefined}
              aria-invalid={Boolean(errors.endDate)}
              {...register("endDate")}
            />
            {errors.endDate ? (
              <p className="text-xs text-destructive">
                {errors.endDate.message}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle>
              2. Select Vehicles ({selectedVehicleIds.length} selected)
            </CardTitle>
            <CardDescription>
              {availableCount} of {approvedVehicles.length} approved active{" "}
              {approvedVehicles.length === 1 ? "vehicle" : "vehicles"} available
              for the selected dates.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loadingAvailability || !hasValidDateRange}
            onClick={() => setRefreshKey((k) => k + 1)}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loadingAvailability ? "animate-spin" : ""}`}
            />
            Refresh Availability
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {availabilityError ? (
            <Alert variant="warning">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{availabilityError}</AlertDescription>
            </Alert>
          ) : null}

          <VehicleMultiSelect
            vehicles={approvedVehicles}
            unavailableVehicleIds={unavailableVehicleIds}
            selectedVehicleIds={selectedVehicleIds}
            loadingAvailability={loadingAvailability}
            disabled={isSubmitting}
            onChange={(nextIds) =>
              setValue("vehicleIds", nextIds, { shouldValidate: true })
            }
          />

          {errors.vehicleIds ? (
            <p className="text-xs text-destructive">
              {errors.vehicleIds.message}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>3. Customer &amp; Event Details</CardTitle>
          <CardDescription>
            Customer details are private and visible only to you as the booking
            creator.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="lot-booking-customer-name">
                Customer Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="lot-booking-customer-name"
                type="text"
                placeholder="e.g. Rajesh Verma"
                aria-invalid={Boolean(errors.customerName)}
                {...register("customerName")}
              />
              {errors.customerName ? (
                <p className="text-xs text-destructive">
                  {errors.customerName.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lot-booking-customer-phone">
                Customer Phone <span className="text-destructive">*</span>
              </Label>
              <Input
                id="lot-booking-customer-phone"
                type="tel"
                placeholder="+91 98765 43210"
                aria-invalid={Boolean(errors.customerPhone)}
                {...register("customerPhone")}
              />
              {errors.customerPhone ? (
                <p className="text-xs text-destructive">
                  {errors.customerPhone.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lot-booking-notes">Notes</Label>
            <Textarea
              id="lot-booking-notes"
              placeholder="Event type (Barat, Tilak, wedding), pickup location, timing, or special instructions"
              aria-invalid={Boolean(errors.notes)}
              {...register("notes")}
            />
            {errors.notes ? (
              <p className="text-xs text-destructive">{errors.notes.message}</p>
            ) : null}
          </div>
        </CardContent>

        <CardFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button asChild type="button" variant="outline" disabled={isSubmitting}>
            <Link href={ROUTES.lotBookings(lotId)}>Cancel</Link>
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting || loadingAvailability}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating booking...
              </>
            ) : (
              "Create Lot Booking"
            )}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
