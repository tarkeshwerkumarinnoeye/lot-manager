import Link from "next/link";
import { ArrowRight, Building2, Car, Clock, Users } from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { ROUTES } from "@/lib/constants/routes";
import type { UserActiveLotItem } from "@/types/app.types";

interface LotCardProps {
  lot: UserActiveLotItem;
}

export function LotCard({ lot }: LotCardProps) {
  const isManager = lot.role === "MANAGER";

  return (
    <Card className="flex flex-col justify-between">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <Link
                href={ROUTES.lotDetail(lot.lot_id)}
                className="block truncate text-base font-semibold tracking-tight text-foreground hover:text-primary"
              >
                {lot.lot_name}
              </Link>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <StatusBadge status={lot.role} />
                <StatusBadge status={lot.status} />
              </div>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pb-4">
        <div className="grid grid-cols-2 gap-3 rounded-lg bg-secondary/50 p-3 text-xs">
          <div className="space-y-0.5">
            <p className="flex items-center gap-1 text-muted-foreground">
              <Car className="h-3.5 w-3.5" />
              {isManager ? "Approved Vehicles" : "Your Approved"}
            </p>
            <p className="text-base font-semibold text-foreground">
              {lot.approved_vehicle_count}
            </p>
          </div>
          <div className="space-y-0.5">
            <p className="flex items-center gap-1 text-muted-foreground">
              <Users className="h-3.5 w-3.5" />
              Active Members
            </p>
            <p className="text-base font-semibold text-foreground">
              {lot.active_member_count !== null ? lot.active_member_count : "—"}
            </p>
          </div>
        </div>

        {isManager && lot.pending_requests_count > 0 ? (
          <Badge variant="warning" className="gap-1">
            <Clock className="h-3 w-3" />
            {lot.pending_requests_count} pending{" "}
            {lot.pending_requests_count === 1 ? "request" : "requests"} to review
          </Badge>
        ) : null}
      </CardContent>

      <CardFooter className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button asChild size="sm">
          <Link href={ROUTES.lotDetail(lot.lot_id)}>
            Open Lot
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={ROUTES.lotVehicles(lot.lot_id)}>Vehicles</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={ROUTES.lotBookings(lot.lot_id)}>Bookings</Link>
        </Button>
        {isManager ? (
          <>
            <Button asChild variant="outline" size="sm">
              <Link href={ROUTES.lotMembers(lot.lot_id)}>Members</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={ROUTES.lotSettings(lot.lot_id)}>Settings</Link>
            </Button>
          </>
        ) : null}
      </CardFooter>
    </Card>
  );
}
