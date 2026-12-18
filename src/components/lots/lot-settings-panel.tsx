"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  Loader2,
  Lock,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { EmptyState } from "@/components/common/empty-state";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  lotNameFormSchema,
  type LotNameFormValues,
} from "@/lib/validations/settings";
import {
  saveMemberAvailabilityOverride,
  updateLotAvailabilitySetting,
  updateLotName,
} from "@/services/settings.service";
import type { LotSettings, MemberOverrideItem } from "@/types/app.types";

type OverrideSelectValue = "inherit" | "allow" | "deny";

interface LotSettingsPanelProps {
  lotId: string;
  initialLotName: string;
  initialSettings: LotSettings;
  memberOverrides: MemberOverrideItem[];
}

function toSelectValue(value: boolean | null): OverrideSelectValue {
  if (value === true) return "allow";
  if (value === false) return "deny";
  return "inherit";
}

function fromSelectValue(value: OverrideSelectValue): boolean | null {
  if (value === "allow") return true;
  if (value === "deny") return false;
  return null;
}

export function LotSettingsPanel({
  lotId,
  initialLotName,
  initialSettings,
  memberOverrides,
}: LotSettingsPanelProps) {
  const router = useRouter();
  const [availabilityEnabled, setAvailabilityEnabled] = useState(
    initialSettings.owners_can_view_other_vehicle_availability
  );
  const [savingLotToggle, setSavingLotToggle] = useState(false);
  const [savingMemberId, setSavingMemberId] = useState<string | null>(null);
  const [overrideError, setOverrideError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<LotNameFormValues>({
    resolver: zodResolver(lotNameFormSchema),
    defaultValues: {
      name: initialLotName,
    },
  });

  async function onRenameSubmit(values: LotNameFormValues) {
    const res = await updateLotName(lotId, values.name);
    if (!res.ok) {
      toast.error(res.error ?? "Unable to update lot name.");
      return;
    }
    toast.success("Lot name updated");
    router.refresh();
  }

  async function handleAvailabilityToggle(nextChecked: boolean) {
    setSavingLotToggle(true);
    const previous = availabilityEnabled;
    setAvailabilityEnabled(nextChecked);

    const res = await updateLotAvailabilitySetting(lotId, nextChecked);
    setSavingLotToggle(false);

    if (!res.ok) {
      setAvailabilityEnabled(previous);
      toast.error(res.error ?? "Unable to update lot visibility setting.");
      return;
    }

    toast.success(
      nextChecked
        ? "Owners can now view other approved vehicles' availability by default"
        : "Owners now see only their own vehicles' availability by default"
    );
    router.refresh();
  }

  async function handleOverrideChange(
    member: MemberOverrideItem,
    nextVal: OverrideSelectValue
  ) {
    setOverrideError(null);
    setSavingMemberId(member.user_id);

    const res = await saveMemberAvailabilityOverride({
      lotId,
      targetUserId: member.user_id,
      existingPermissionId: member.permission_id,
      value: fromSelectValue(nextVal),
    });

    setSavingMemberId(null);

    if (!res.ok) {
      setOverrideError(
        res.error ?? "Unable to save individual member permission override."
      );
      toast.error(res.error ?? "Unable to save override.");
      return;
    }

    toast.success(`Updated visibility override for ${member.display_name}`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* General lot details */}
      <Card>
        <CardHeader>
          <CardTitle>Lot Details</CardTitle>
          <CardDescription>
            Update the display name for this vehicle lot.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit(onRenameSubmit)} noValidate>
          <CardContent className="max-w-md space-y-2">
            <Label htmlFor="settings-lot-name">Lot Name</Label>
            <Input
              id="settings-lot-name"
              type="text"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            {errors.name ? (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            ) : null}
          </CardContent>
          <CardFooter>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting || !isDirty}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Lot Name"
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>

      {/* Lot-wide visibility settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Lot-Wide Visibility Settings
          </CardTitle>
          <CardDescription>
            Default permissions inherited by active vehicle owners in this lot.
            Individual member overrides below take precedence over these
            defaults, and backend authorization remains authoritative.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <Label
                htmlFor="lot-availability-visibility"
                className="text-sm font-semibold"
              >
                Owners can view other vehicle availability
              </Label>
              <p className="text-xs text-muted-foreground">
                When enabled, active vehicle owners can see reservation dates of
                other approved vehicles in this lot (customer names and phone
                numbers are never exposed).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={availabilityEnabled ? "success" : "secondary"}>
                {availabilityEnabled ? "Allowed" : "Restricted"}
              </Badge>
              <Switch
                id="lot-availability-visibility"
                checked={availabilityEnabled}
                disabled={savingLotToggle}
                onCheckedChange={handleAvailabilityToggle}
              />
            </div>
          </div>

          <Separator />

          <div className="flex flex-col gap-3 opacity-75 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Label
                  htmlFor="lot-identity-visibility"
                  className="text-sm font-semibold text-muted-foreground"
                >
                  Owners can view other owner identities
                </Label>
                <Badge variant="outline" className="gap-1">
                  <Lock className="h-3 w-3" />
                  Backend Pending
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                This setting is kept disabled until a secure backend identity
                visibility implementation is confirmed.
              </p>
            </div>
            <Switch
              id="lot-identity-visibility"
              checked={false}
              disabled
              aria-disabled="true"
            />
          </div>
        </CardContent>
      </Card>

      {/* Individual member visibility overrides */}
      <Card id="member-overrides">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Individual Member Visibility Overrides
          </CardTitle>
          <CardDescription>
            Override the lot-wide availability default for specific active
            vehicle owners. Lot managers always retain full lot availability
            access.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {overrideError ? (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{overrideError}</AlertDescription>
            </Alert>
          ) : null}

          {memberOverrides.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No active vehicle owner members yet"
              description="Approve vehicle owner membership requests on the Members tab to configure individual visibility overrides."
            />
          ) : (
            <div className="space-y-3">
              {memberOverrides.map((member) => {
                const overrideVal = toSelectValue(
                  member.can_view_other_vehicle_availability
                );
                const effectiveAllowed =
                  member.can_view_other_vehicle_availability !== null
                    ? member.can_view_other_vehicle_availability
                    : availabilityEnabled;
                const isSaving = savingMemberId === member.user_id;

                return (
                  <div
                    key={member.membership_id}
                    className="flex flex-col gap-4 rounded-xl border border-border bg-secondary/20 p-4 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="space-y-1.5">
                      <p className="text-sm font-semibold text-foreground">
                        {member.display_name}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span>
                          Lot default:{" "}
                          <strong className="text-foreground">
                            {availabilityEnabled ? "Allow" : "Restrict"}
                          </strong>
                        </span>
                        <span>·</span>
                        <Badge
                          variant={effectiveAllowed ? "success" : "secondary"}
                        >
                          Effective:{" "}
                          {effectiveAllowed
                            ? "Can view other vehicles"
                            : "Own vehicles only"}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <div className="space-y-1">
                        <Label
                          htmlFor={`override-avail-${member.user_id}`}
                          className="text-xs text-muted-foreground"
                        >
                          Other Vehicle Availability
                        </Label>
                        <Select
                          value={overrideVal}
                          disabled={isSaving}
                          onValueChange={(val) =>
                            void handleOverrideChange(
                              member,
                              val as OverrideSelectValue
                            )
                          }
                        >
                          <SelectTrigger
                            id={`override-avail-${member.user_id}`}
                            className="w-full sm:w-52"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="inherit">
                              Inherit lot default (
                              {availabilityEnabled ? "Allow" : "Restrict"})
                            </SelectItem>
                            <SelectItem value="allow">
                              Override: Always Allow
                            </SelectItem>
                            <SelectItem value="deny">
                              Override: Always Restrict
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1 opacity-70">
                        <Label className="text-xs text-muted-foreground">
                          Other Owner Identities
                        </Label>
                        <div className="flex h-10 items-center rounded-md border border-border bg-secondary/50 px-3 text-xs text-muted-foreground">
                          <Lock className="mr-1.5 h-3.5 w-3.5" />
                          Disabled (backend pending)
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
