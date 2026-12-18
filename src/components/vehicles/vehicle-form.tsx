"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2 } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import {
  normalizeRegistrationPreview,
  VEHICLE_TYPES,
} from "@/lib/constants/vehicle-types";
import {
  vehicleFormSchema,
  type VehicleFormValues,
} from "@/lib/validations/vehicle";
import { createVehicle, updateVehicle } from "@/services/vehicle.service";
import type { Vehicle } from "@/types/app.types";

interface VehicleFormProps {
  mode: "create" | "edit";
  initialVehicle?: Vehicle;
}

export function VehicleForm({ mode, initialVehicle }: VehicleFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const isEdit = mode === "edit" && Boolean(initialVehicle);
  const cancelHref = isEdit && initialVehicle
    ? ROUTES.vehicleDetail(initialVehicle.id)
    : ROUTES.vehicles;

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: {
      registration_number: initialVehicle?.registration_number ?? "",
      vehicle_type: initialVehicle?.vehicle_type ?? "",
      make: initialVehicle?.make ?? "",
      model: initialVehicle?.model ?? "",
      color: initialVehicle?.color ?? "",
      seat_count:
        initialVehicle?.seat_count !== null &&
        initialVehicle?.seat_count !== undefined
          ? String(initialVehicle.seat_count)
          : "",
      notes: initialVehicle?.notes ?? "",
    },
  });

  const watchedRegistration = useWatch({
    control,
    name: "registration_number",
  });
  const normalizedPreview = normalizeRegistrationPreview(
    watchedRegistration ?? ""
  );

  async function onSubmit(values: VehicleFormValues) {
    setServerError(null);

    const result =
      isEdit && initialVehicle
        ? await updateVehicle(initialVehicle.id, values)
        : await createVehicle(values);

    if (!result.ok) {
      setServerError(result.error ?? "Unable to save vehicle details.");
      return;
    }

    toast.success(
      isEdit ? "Vehicle details updated" : "Vehicle registered successfully"
    );

    const destination = result.vehicleId
      ? ROUTES.vehicleDetail(result.vehicleId)
      : ROUTES.vehicles;
    router.push(destination);
    router.refresh();
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>
          {isEdit ? "Edit Vehicle Details" : "Register a New Vehicle"}
        </CardTitle>
        <CardDescription>
          {isEdit
            ? "Update your vehicle's details below. Ownership and archive status are managed securely by the system."
            : "Enter your vehicle's registration number and specifications. Registration numbers are normalized automatically to prevent duplicates."}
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="vehicle-registration">
                Registration Number <span className="text-destructive">*</span>
              </Label>
              <Input
                id="vehicle-registration"
                type="text"
                placeholder="e.g. UP 32 AB 1234"
                className="uppercase"
                aria-invalid={Boolean(errors.registration_number)}
                {...register("registration_number")}
              />
              {errors.registration_number ? (
                <p className="text-xs text-destructive">
                  {errors.registration_number.message}
                </p>
              ) : normalizedPreview ? (
                <p className="text-xs text-muted-foreground">
                  Normalized ID: <span className="font-mono font-medium">{normalizedPreview}</span>
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Letters, numbers, spaces, or hyphens (3–24 characters).
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vehicle-type">
                Vehicle Type <span className="text-destructive">*</span>
              </Label>
              <Controller
                name="vehicle_type"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger
                      id="vehicle-type"
                      aria-invalid={Boolean(errors.vehicle_type)}
                    >
                      <SelectValue placeholder="Select vehicle type" />
                    </SelectTrigger>
                    <SelectContent>
                      {VEHICLE_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.vehicle_type ? (
                <p className="text-xs text-destructive">
                  {errors.vehicle_type.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="vehicle-make">Make</Label>
              <Input
                id="vehicle-make"
                type="text"
                placeholder="e.g. Toyota, Mahindra, Maruti"
                aria-invalid={Boolean(errors.make)}
                {...register("make")}
              />
              {errors.make ? (
                <p className="text-xs text-destructive">{errors.make.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vehicle-model">Model</Label>
              <Input
                id="vehicle-model"
                type="text"
                placeholder="e.g. Innova Crysta, Scorpio-N"
                aria-invalid={Boolean(errors.model)}
                {...register("model")}
              />
              {errors.model ? (
                <p className="text-xs text-destructive">{errors.model.message}</p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="vehicle-color">Color</Label>
              <Input
                id="vehicle-color"
                type="text"
                placeholder="e.g. Pearl White, Black"
                aria-invalid={Boolean(errors.color)}
                {...register("color")}
              />
              {errors.color ? (
                <p className="text-xs text-destructive">{errors.color.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vehicle-seat-count">Seat Count</Label>
              <Input
                id="vehicle-seat-count"
                type="number"
                inputMode="numeric"
                min={1}
                max={100}
                placeholder="e.g. 7"
                aria-invalid={Boolean(errors.seat_count)}
                {...register("seat_count")}
              />
              {errors.seat_count ? (
                <p className="text-xs text-destructive">
                  {errors.seat_count.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="vehicle-notes">Notes</Label>
            <Textarea
              id="vehicle-notes"
              placeholder="Optional notes (e.g. AC type, carrier, decoration preferences)"
              aria-invalid={Boolean(errors.notes)}
              {...register("notes")}
            />
            {errors.notes ? (
              <p className="text-xs text-destructive">{errors.notes.message}</p>
            ) : null}
          </div>
        </CardContent>

        <CardFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" asChild disabled={isSubmitting}>
            <Link href={cancelHref}>Cancel</Link>
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {isEdit ? "Saving changes..." : "Registering..."}
              </>
            ) : isEdit ? (
              "Save Changes"
            ) : (
              "Register Vehicle"
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
