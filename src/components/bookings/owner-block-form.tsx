"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { AlertCircle, AlertTriangle, Loader2, Lock } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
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
import { formatInclusiveDateRange } from "@/lib/utils/dates";
import {
  ownerBlockSchema,
  type OwnerBlockFormValues,
} from "@/lib/validations/booking";
import {
  checkOwnVehicleDateConflicts,
  createOwnerBlock,
} from "@/services/booking.service";

interface OwnerBlockFormProps {
  vehicleId: string;
  registrationNumber: string;
}

export function OwnerBlockForm({
  vehicleId,
  registrationNumber,
}: OwnerBlockFormProps) {
  const router = useRouter();
  const todayIso = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);
  const [serverError, setServerError] = useState<string | null>(null);
  const [conflictRanges, setConflictRanges] = useState<
    { start: string; end: string }[]
  >([]);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OwnerBlockFormValues>({
    resolver: zodResolver(ownerBlockSchema),
    defaultValues: {
      startDate: todayIso,
      endDate: todayIso,
      notes: "",
    },
  });

  const startDate = useWatch({ control, name: "startDate" });
  const endDate = useWatch({ control, name: "endDate" });

  useEffect(() => {
    let cancelled = false;
    async function check() {
      if (!startDate || !endDate || endDate < startDate) {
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

  async function onSubmit(values: OwnerBlockFormValues) {
    setServerError(null);

    const result = await createOwnerBlock({
      vehicleId,
      startDate: values.startDate,
      endDate: values.endDate,
      notes: values.notes,
    });

    if (!result.ok) {
      setServerError(result.error ?? "Unable to create owner block.");
      return;
    }

    toast.success(`Owner block created for ${registrationNumber}`);
    router.push(ROUTES.bookings);
    router.refresh();
  }

  return (
    <Card className="max-w-xl border-amber-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-amber-600" />
          Mark {registrationNumber} Unavailable
        </CardTitle>
        <CardDescription>
          Create an owner block for maintenance, servicing, or personal use.
          Owner blocks are distinct from customer bookings and block global
          availability across all lots.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="space-y-4">
          {serverError ? (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="block-start">
                Start Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="block-start"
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
              <Label htmlFor="block-end">
                End Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="block-end"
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
                . Choose different dates or cancel the conflicting reservation
                first.
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="block-notes">Reason / Notes</Label>
            <Textarea
              id="block-notes"
              placeholder="e.g. Scheduled servicing, tire replacement, or personal family trip"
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
            <Link href={ROUTES.vehicleDetail(vehicleId)}>Cancel</Link>
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Blocking dates...
              </>
            ) : (
              "Create Owner Block"
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
