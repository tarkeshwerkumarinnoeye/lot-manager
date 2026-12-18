"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, parseISO } from "date-fns";
import { AlertCircle, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
  profileFormSchema,
  type ProfileFormValues,
} from "@/lib/validations/settings";
import { updateOwnProfile } from "@/services/settings.service";
import type { Profile } from "@/types/app.types";

interface ProfileFormProps {
  email: string;
  profile: Profile | null;
  isLotManager: boolean;
  activeLotCount: number;
}

export function ProfileForm({
  email,
  profile,
  isLotManager,
  activeLotCount,
}: ProfileFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      fullName: profile?.full_name ?? "",
      phone: profile?.phone ?? "",
    },
  });

  async function onSubmit(values: ProfileFormValues) {
    setServerError(null);
    const res = await updateOwnProfile(values);
    if (!res.ok) {
      setServerError(res.error ?? "Unable to update profile.");
      return;
    }

    toast.success("Profile updated");
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>
            Update your name and phone number. Your email address is managed
            securely through Supabase Authentication.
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
              <Label htmlFor="profile-email">Email</Label>
              <Input
                id="profile-email"
                type="email"
                value={email}
                disabled
                readOnly
                className="bg-secondary/60"
              />
              <p className="text-xs text-muted-foreground">
                Managed through Supabase Auth and cannot be edited here.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-full-name">
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="profile-full-name"
                type="text"
                autoComplete="name"
                placeholder="Enter your full name"
                aria-invalid={Boolean(errors.fullName)}
                {...register("fullName")}
              />
              {errors.fullName ? (
                <p className="text-xs text-destructive">
                  {errors.fullName.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-phone">Phone Number</Label>
              <Input
                id="profile-phone"
                type="tel"
                autoComplete="tel"
                placeholder="+91 98765 43210"
                aria-invalid={Boolean(errors.phone)}
                {...register("phone")}
              />
              {errors.phone ? (
                <p className="text-xs text-destructive">
                  {errors.phone.message}
                </p>
              ) : null}
            </div>
          </CardContent>

          <CardFooter className="flex justify-end">
            <Button type="submit" disabled={isSubmitting || !isDirty}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving changes...
                </>
              ) : (
                "Save Profile"
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Account Summary</CardTitle>
          <CardDescription>
            Roles and membership authority are managed exclusively by the
            backend.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Account Access
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <Badge variant={isLotManager ? "default" : "secondary"}>
                <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                {isLotManager ? "Lot Manager & Owner" : "Vehicle Owner"}
              </Badge>
              <Badge variant="outline">
                {activeLotCount} active {activeLotCount === 1 ? "lot" : "lots"}
              </Badge>
            </div>
          </div>

          {profile?.created_at ? (
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Member Since
              </p>
              <p className="mt-1 text-foreground">
                {format(parseISO(profile.created_at), "dd MMM yyyy")}
              </p>
            </div>
          ) : null}

          <div className="pt-2">
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href={ROUTES.resetPassword}>
                <KeyRound className="h-4 w-4" />
                Change Password
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
