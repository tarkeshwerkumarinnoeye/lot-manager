"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import { Check, Loader2, Phone, UserMinus, UserPlus, Users, X } from "lucide-react";
import { toast } from "sonner";
import { ConfirmationDialog } from "@/components/common/confirmation-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { StatusBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  reinstateLotMember,
  removeLotMember,
  reviewLotMembership,
} from "@/services/lot.service";
import type { LotMemberItem } from "@/types/app.types";

type MemberFilter = "all" | "PENDING" | "ACTIVE" | "PAST";

interface MemberTableProps {
  members: LotMemberItem[];
  isManager: boolean;
}

function getMemberDisplayName(member: LotMemberItem): string {
  const fullName = member.profile?.full_name?.trim();
  if (fullName) {
    return fullName;
  }
  if (member.is_current_user) {
    return "You";
  }
  return `Member #${member.user_id.slice(0, 8)}`;
}

function getMemberPhone(member: LotMemberItem): string | null {
  const phone = member.profile?.phone?.trim();
  return phone ? phone : null;
}

export function MemberTable({ members, isManager }: MemberTableProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<MemberFilter>("all");
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<LotMemberItem | null>(null);
  const [removeTarget, setRemoveTarget] = useState<LotMemberItem | null>(null);
  const [reinstateTarget, setReinstateTarget] = useState<LotMemberItem | null>(
    null
  );
  const [mutating, setMutating] = useState(false);

  const counts = useMemo(() => {
    let pending = 0;
    let active = 0;
    let past = 0;
    for (const m of members) {
      if (m.status === "PENDING") pending += 1;
      else if (m.status === "ACTIVE") active += 1;
      else past += 1;
    }
    return { all: members.length, pending, active, past };
  }, [members]);

  const filteredMembers = useMemo(() => {
    if (filter === "all") return members;
    if (filter === "PAST") {
      return members.filter(
        (m) => m.status === "REJECTED" || m.status === "REMOVED"
      );
    }
    return members.filter((m) => m.status === filter);
  }, [members, filter]);

  async function handleApprove(member: LotMemberItem) {
    setApprovingId(member.id);
    const result = await reviewLotMembership(member.id, true);
    setApprovingId(null);

    if (!result.ok) {
      toast.error(result.error ?? "Unable to approve membership.");
      return;
    }

    toast.success("Member approved");
    router.refresh();
  }

  async function handleConfirmReject() {
    if (!rejectTarget) return;
    setMutating(true);
    const result = await reviewLotMembership(rejectTarget.id, false);
    setMutating(false);

    if (!result.ok) {
      toast.error(result.error ?? "Unable to reject membership.");
      return;
    }

    toast.success("Membership request rejected");
    setRejectTarget(null);
    router.refresh();
  }

  async function handleConfirmRemove() {
    if (!removeTarget) return;
    setMutating(true);
    const result = await removeLotMember(removeTarget.id);
    setMutating(false);

    if (!result.ok) {
      toast.error(result.error ?? "Unable to remove member.");
      return;
    }

    toast.success("Member removed from lot");
    setRemoveTarget(null);
    router.refresh();
  }

  async function handleConfirmReinstate() {
    if (!reinstateTarget) return;
    setMutating(true);
    const result = await reinstateLotMember(reinstateTarget.id);
    setMutating(false);

    if (!result.ok) {
      toast.error(result.error ?? "Unable to add member back.");
      return;
    }

    toast.success("Member added back to lot");
    setReinstateTarget(null);
    router.refresh();
  }

  function renderActions(member: LotMemberItem) {
    if (!isManager || member.is_current_user) {
      return null;
    }

    if (member.status === "PENDING" && member.role === "OWNER") {
      const isApproving = approvingId === member.id;
      return (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            disabled={isApproving || mutating}
            onClick={() => handleApprove(member)}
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
            disabled={isApproving || mutating}
            className="text-destructive hover:bg-red-50 hover:text-destructive"
            onClick={() => setRejectTarget(member)}
          >
            <X className="h-3.5 w-3.5" />
            Reject
          </Button>
        </div>
      );
    }

    if (member.status === "ACTIVE" && member.role === "OWNER") {
      return (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={mutating}
          className="text-destructive hover:bg-red-50 hover:text-destructive"
          onClick={() => setRemoveTarget(member)}
        >
          <UserMinus className="h-3.5 w-3.5" />
          Remove
        </Button>
      );
    }

    if (
      (member.status === "REMOVED" || member.status === "REJECTED") &&
      member.role === "OWNER"
    ) {
      return (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={mutating}
          onClick={() => setReinstateTarget(member)}
        >
          <UserPlus className="h-3.5 w-3.5" />
          Add Back
        </Button>
      );
    }

    return null;
  }

  return (
    <div className="space-y-5">
      {isManager ? (
        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Filter lot members by status"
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
            variant={filter === "ACTIVE" ? "default" : "outline"}
            onClick={() => setFilter("ACTIVE")}
          >
            Active ({counts.active})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={filter === "PAST" ? "default" : "outline"}
            onClick={() => setFilter("PAST")}
          >
            Rejected / Removed ({counts.past})
          </Button>
        </div>
      ) : null}

      {filteredMembers.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No members match this filter"
          description="Share your Lot ID with vehicle owners so they can request membership."
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-secondary/50 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Requested</th>
                  <th className="px-4 py-3">Reviewed</th>
                  {isManager ? (
                    <th className="px-4 py-3 text-right">Actions</th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredMembers.map((member) => {
                  const phone = getMemberPhone(member);
                  return (
                    <tr key={member.id} className="hover:bg-secondary/20">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">
                            {getMemberDisplayName(member)}
                          </span>
                          {member.is_current_user ? (
                            <Badge variant="outline">You</Badge>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground">
                        {phone ? (
                          <a
                            href={`tel:${phone.replace(/\s+/g, "")}`}
                            className="inline-flex items-center gap-1.5 text-foreground hover:text-primary hover:underline"
                          >
                            <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>{phone}</span>
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={member.role} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={member.status} />
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground">
                        {format(parseISO(member.requested_at), "dd MMM yyyy")}
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground">
                        {member.reviewed_at
                          ? format(parseISO(member.reviewed_at), "dd MMM yyyy")
                          : "—"}
                      </td>
                      {isManager ? (
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex justify-end">
                            {renderActions(member) ?? (
                              <span className="text-xs text-muted-foreground">
                                —
                              </span>
                            )}
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="grid gap-3 md:hidden">
            {filteredMembers.map((member) => {
              const actions = renderActions(member);
              const phone = getMemberPhone(member);
              return (
                <Card key={member.id}>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-foreground">
                          {getMemberDisplayName(member)}
                        </p>
                        {member.is_current_user ? (
                          <Badge variant="outline">You</Badge>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={member.role} />
                        <StatusBadge status={member.status} />
                      </div>
                    </div>

                    <div className="space-y-1 text-xs text-muted-foreground">
                      <p className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 shrink-0" />
                        {phone ? (
                          <a
                            href={`tel:${phone.replace(/\s+/g, "")}`}
                            className="font-medium text-foreground hover:text-primary hover:underline"
                          >
                            {phone}
                          </a>
                        ) : (
                          <span>No phone number on profile</span>
                        )}
                      </p>
                      <p>
                        Requested:{" "}
                        {format(parseISO(member.requested_at), "dd MMM yyyy")}
                      </p>
                      <p>
                        Reviewed:{" "}
                        {member.reviewed_at
                          ? format(parseISO(member.reviewed_at), "dd MMM yyyy")
                          : "—"}
                      </p>
                    </div>

                    {actions ? (
                      <div className="border-t border-border pt-3">
                        {actions}
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}

      <ConfirmationDialog
        open={Boolean(rejectTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !mutating) {
            setRejectTarget(null);
          }
        }}
        title="Reject membership request?"
        description="This owner will not be granted access to this lot."
        confirmLabel="Reject Request"
        destructive
        loading={mutating}
        onConfirm={handleConfirmReject}
      />

      <ConfirmationDialog
        open={Boolean(removeTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !mutating) {
            setRemoveTarget(null);
          }
        }}
        title="Remove member from lot?"
        description="Removing this member revokes their active access to this lot immediately. Their profile, vehicles, bookings, and historical lot associations will be preserved."
        confirmLabel="Remove Member"
        destructive
        loading={mutating}
        onConfirm={handleConfirmRemove}
      />

      <ConfirmationDialog
        open={Boolean(reinstateTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !mutating) {
            setReinstateTarget(null);
          }
        }}
        title="Add member back to lot?"
        description="This immediately restores active owner membership in this lot. Any previously approved vehicles remain associated with this lot."
        confirmLabel="Add Back"
        loading={mutating}
        onConfirm={handleConfirmReinstate}
      />
    </div>
  );
}
