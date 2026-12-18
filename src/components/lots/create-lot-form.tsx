"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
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
import { ROUTES } from "@/lib/constants/routes";
import {
  createLotSchema,
  type CreateLotFormValues,
} from "@/lib/validations/lot";
import { createLot } from "@/services/lot.service";

export function CreateLotForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateLotFormValues>({
    resolver: zodResolver(createLotSchema),
    defaultValues: {
      name: "",
    },
  });

  async function onSubmit(values: CreateLotFormValues) {
    setServerError(null);
    const result = await createLot(values.name);

    if (!result.ok || !result.id) {
      setServerError(result.error ?? "Unable to create lot.");
      return;
    }

    toast.success("Lot created successfully");
    router.push(ROUTES.lotDetail(result.id));
    router.refresh();
  }

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>Create a Vehicle Lot</CardTitle>
        <CardDescription>
          Creating a lot automatically assigns you as its active lot manager and
          initializes default privacy settings.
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

          <div className="space-y-1.5">
            <Label htmlFor="lot-name">
              Lot Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="lot-name"
              type="text"
              placeholder="e.g. Sharma Wedding Fleet — Gomti Nagar"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            {errors.name ? (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Use a recognizable name for vehicle owners joining your lot (2–120
                characters).
              </p>
            )}
          </div>
        </CardContent>

        <CardFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button asChild type="button" variant="outline" disabled={isSubmitting}>
            <Link href={ROUTES.lots}>Cancel</Link>
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating lot...
              </>
            ) : (
              "Create Lot"
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
