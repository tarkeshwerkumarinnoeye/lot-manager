import { Badge, type BadgeProps } from "@/components/ui/badge";

type KnownStatus =
  | "ACTIVE"
  | "APPROVED"
  | "PENDING"
  | "REJECTED"
  | "REMOVED"
  | "CANCELLED"
  | "ARCHIVED"
  | "LOT"
  | "INDEPENDENT"
  | "OWNER_BLOCK"
  | "MANAGER"
  | "OWNER";

const STATUS_CONFIG: Record<
  KnownStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  ACTIVE: { label: "Active", variant: "success" },
  APPROVED: { label: "Approved", variant: "success" },
  PENDING: { label: "Pending", variant: "warning" },
  REJECTED: { label: "Rejected", variant: "destructive" },
  REMOVED: { label: "Removed", variant: "secondary" },
  CANCELLED: { label: "Cancelled", variant: "secondary" },
  ARCHIVED: { label: "Archived", variant: "secondary" },
  LOT: { label: "Lot Booking", variant: "default" },
  INDEPENDENT: { label: "Independent", variant: "outline" },
  OWNER_BLOCK: { label: "Owner Block", variant: "warning" },
  MANAGER: { label: "Manager", variant: "default" },
  OWNER: { label: "Owner", variant: "secondary" },
};

interface StatusBadgeProps {
  status: KnownStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  return (
    <Badge variant={config.variant} className={className}>
      {config.label}
    </Badge>
  );
}
