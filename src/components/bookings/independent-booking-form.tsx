"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { AlertCircle, AlertTriangle, Car, Info, Loader2, Plus } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ROUTES } from "@/lib/constants/routes";
import { formatInclusiveDateRange } from "@/lib/utils/dates";
import {
  independentBookingSchema,
  type IndependentBookingFormValues,
} from "@/lib/validations/booking";
import {
  checkOwnVehicleDateConflicts,
  createIndependentBooking,
} from "@/services/booking.service";
import type { SubmittableVehicleOption } from "@/types/app.types";

interface IndependentBookingFormProps {
  vehicles: SubmittableVehicleOption[];
  defaultVehicleId?: string;
}

export function IndependentBookingForm({
  vehicles,
  defaultVehicleId,
}: IndependentBookingFormProps) {
  const router = useRouter();
  const todayIso = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);
  const validDefaultVehicle =
    vehicles.find((v) => v.id === defaultVehicleId)?.id ??
    (vehicles.length === 1 ? (vehicles[0]?.id ?? "") : "");

  const [serverError, setServerError] = useState<string | null>(null);
  const [conflictRanges, setConflictRanges] = useState<
    { start: string; end: string }[]
  >([]);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<IndependentBookingFormValues>({
    resolver: zodResolver(independentBookingSchema),
    defaultValues: {
      vehicleId: validDefaultVehicle,
      startDate: todayIso,
      endDate: todayIso,
      customerName: "",
      customerPhone: "",
      notes: "",
    },
  });

  const vehicleId = useWatch({ control, name: "vehicleId" });
  const startDate = useWatch({ control, name: "startDate" });
  const endDate = useWatch({ control, name: "endDate" });

  useEffect(() => {
    let cancelled = false;
    async function check() {
      if (!vehicleId || !startDate || !endDate || endDate < startDate) {
        setConflictRanges([]);
        return;
      }
      const res = await checkOwnVehicleDateConflicts(
        vehicleId,
        startDate,
        endDate
      );
      if (!cancelled) {
        setConflictRanges(res.conflictRanges);
      }
    }
    void check();
    return () => {
      cancelled = true;
    };
  }, [vehicleId, startDate, endDate]);

  async function onSubmit(values: IndependentBookingFormValues) {
    setServerError(null);

    const result = await createIndependentBooking({
      vehicleId: values.vehicleId,
      startDate: values.startDate,
      endDate: values.endDate,
      customerName: values.customerName,
      customerPhone: values.customerPhone,
      notes: values.notes,
    });

    if (!result.ok) {
      setServerError(result.error ?? "Unable to create independent booking.");
      return;
    }

    toast.success("Independent booking created");
    router.push(ROUTES.bookings);
    router.refresh();
  }

  if (vehicles.length === 0) {
    return (
      <EmptyState
        icon={<Car className="h-5 w-5" />}
        title="No active vehicles available"
        description="Register an active vehicle under your account before creating an independent booking."
        action={
          <Button asChild size="sm">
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
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Create Independent Booking</CardTitle>
        <CardDescription>
          Book one of your own active vehicles directly. This blocks global
          vehicle availability across all lots.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="space-y-5">
          {serverError ? (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          ) : null}

          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>Privacy &amp; lot notifications</AlertTitle>
            <AlertDescription>
              Active managers of lots containing this vehicle will be notified
              that the vehicle is unavailable, without sharing your customer
              name or phone number.
            </AlertDescription>
          </Alert>

          <div className="space-y-1.5">
            <Label htmlFor="ind-booking-vehicle">
              Vehicle <span className="text-destructive">*</span>
            </Label>
            <Controller
              name="vehicleId"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isSubmitting}
                >
                  <SelectTrigger
                    id="ind-booking-vehicle"
                    aria-invalid={Boolean(errors.vehicleId)}
                  >
                    <SelectValue placeholder="Select one of your active vehicles" />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicles.map((v) => {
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
              )}
            />
            {errors.vehicleId ? (
              <p className="text-xs text-destructive">
                {errors.vehicleId.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ind-booking-start">
                Start Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="ind-booking-start"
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
              <Label htmlFor="ind-booking-end">
                End Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="ind-booking-end"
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
          </div>

          {conflictRanges.length > 0 ? (
            <Alert variant="warning">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Existing reservation overlap detected</AlertTitle>
              <AlertDescription>
                This vehicle already has an active reservation covering{" "}
                {conflictRanges
                  .map((r) => formatInclusiveDateRange(r.start, r.end))
                  .join(", ")}
                . Choose non-overlapping dates.
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ind-booking-customer-name">
                Customer Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="ind-booking-customer-name"
                type="text"
                placeholder="e.g. Suresh Gupta"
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
              <Label htmlFor="ind-booking-customer-phone">Customer Phone</Label>
              <Input
                id="ind-booking-customer-phone"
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
            <Label htmlFor="ind-booking-notes">Notes</Label>
            <Textarea
              id="ind-booking-notes"
              placeholder="Optional event details, pickup notes, or reminders"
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
            <Link href={ROUTES.bookings}>Cancel</Link>
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating booking...
              </>
            ) : (
              "Create Independent Booking"
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
