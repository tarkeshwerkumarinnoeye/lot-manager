"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, parseISO } from "date-fns";
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { StatusBadge } from "@/components/common/status-badge";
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
import { ROUTES } from "@/lib/constants/routes";
import { joinLotSchema, type JoinLotFormValues } from "@/lib/validations/lot";
import { requestToJoinLot } from "@/services/lot.service";
import type { UserMembershipRequestItem } from "@/types/app.types";

interface JoinLotFormProps {
  existingMemberships: UserMembershipRequestItem[];
}

export function JoinLotForm({ existingMemberships }: JoinLotFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [rejoiningLotId, setRejoiningLotId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<JoinLotFormValues>({
    resolver: zodResolver(joinLotSchema),
    defaultValues: {
      lotId: "",
    },
  });

  async function onSubmit(values: JoinLotFormValues) {
    setServerError(null);
    setSuccessMessage(null);

    const normalizedId = values.lotId.trim().toLowerCase();
    const existing = existingMemberships.find(
      (m) => m.lot_id.toLowerCase() === normalizedId
    );

    if (existing) {
      if (existing.status === "ACTIVE") {
        setServerError("You are already an active member of this lot.");
        return;
      }
      if (existing.status === "PENDING") {
        setServerError(
          "You already have a pending membership request for this lot. Please wait for the lot manager to review it."
        );
        return;
      }
    }

    const result = await requestToJoinLot(values.lotId.trim());
    if (!result.ok) {
      setServerError(result.error ?? "Unable to submit join request.");
      return;
    }

    toast.success("Membership request submitted");
    setSuccessMessage(
      "Your request has been sent to the lot manager. Once approved, this lot will appear under My Lots and you can submit your vehicles."
    );
    reset();
    router.refresh();
  }

  async function handleQuickRejoin(lotId: string) {
    setServerError(null);
    setSuccessMessage(null);
    setRejoiningLotId(lotId);

    const result = await requestToJoinLot(lotId);
    setRejoiningLotId(null);

    if (!result.ok) {
      toast.error(result.error ?? "Unable to submit rejoin request.");
      setServerError(result.error ?? "Unable to submit rejoin request.");
      return;
    }

    toast.success("Rejoin request sent to lot manager");
    setSuccessMessage(
      "Your rejoin request has been sent to the lot manager for approval."
    );
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Request Lot Membership</CardTitle>
          <CardDescription>
            Enter the Lot ID shared by a lot manager. Lots are private and not
            publicly listed.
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

            {successMessage ? (
              <Alert variant="success">
                <CheckCircle2 className="h-4 w-4" />
                <AlertTitle>Request submitted</AlertTitle>
                <AlertDescription>{successMessage}</AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="join-lot-id">
                Lot Identifier (Lot ID) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="join-lot-id"
                type="text"
                placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
                className="font-mono text-xs sm:text-sm"
                aria-invalid={Boolean(errors.lotId)}
                {...register("lotId")}
              />
              {errors.lotId ? (
                <p className="text-xs text-destructive">
                  {errors.lotId.message}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Ask the lot manager to copy their Lot ID from the Lot Overview
                  page.
                </p>
              )}
            </div>
          </CardContent>

          <CardFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button asChild type="button" variant="outline" disabled={isSubmitting}>
              <Link href={ROUTES.lots}>Back to My Lots</Link>
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending request...
                </>
              ) : (
                "Send Join Request"
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your Membership Statuses</CardTitle>
          <CardDescription>
            History of your lot memberships and pending join requests.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {existingMemberships.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-secondary/40 px-4 py-8 text-center">
              <Info className="mx-auto mb-2 h-5 w-5 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">
                No membership requests yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Requests you send will show their approval status here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {existingMemberships.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.lot_name ? (
                        item.status === "ACTIVE" ? (
                          <Link
                            href={ROUTES.lotDetail(item.lot_id)}
                            className="hover:text-primary hover:underline"
                          >
                            {item.lot_name}
                          </Link>
                        ) : (
                          item.lot_name
                        )
                      ) : (
                        <span className="font-mono text-xs">
                          Lot {item.lot_id.slice(0, 8)}...
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Requested{" "}
                      {format(parseISO(item.requested_at), "dd MMM yyyy")}
                      {item.reviewed_at
                        ? ` · Reviewed ${format(parseISO(item.reviewed_at), "dd MMM yyyy")}`
                        : ""}
                    </p>
                    {item.status === "REMOVED" || item.status === "REJECTED" ? (
                      <p className="text-xs text-muted-foreground">
                        {item.status === "REMOVED"
                          ? "Previously removed from this lot. You can send a new request to rejoin."
                          : "Previous request was rejected. You can request to join again."}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <StatusBadge status={item.role} />
                    <StatusBadge status={item.status} />
                    {item.status === "REMOVED" || item.status === "REJECTED" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isSubmitting || rejoiningLotId !== null}
                        onClick={() => handleQuickRejoin(item.lot_id)}
                      >
                        {rejoiningLotId === item.lot_id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RotateCcw className="h-3.5 w-3.5" />
                        )}
                        Request to Rejoin
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
