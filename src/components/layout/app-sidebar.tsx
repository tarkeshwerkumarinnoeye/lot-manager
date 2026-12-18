"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { CarFront, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ROUTES, SIDEBAR_NAV_ITEMS } from "@/lib/constants/routes";
import { cn } from "@/lib/utils/cn";
import { signOutUser } from "@/services/auth.service";
import type { UserContext } from "@/types/app.types";
import { NavIcon } from "./nav-icon";

interface AppSidebarProps {
  userContext: UserContext;
  onNavigate?: () => void;
  className?: string;
}

export function AppSidebar({
  userContext,
  onNavigate,
  className,
}: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const displayName = userContext.profile?.full_name?.trim() || userContext.email;

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    const result = await signOutUser();
    if (!result.ok) {
      toast.error(result.error ?? "Failed to sign out");
      setSigningOut(false);
      return;
    }
    onNavigate?.();
    toast.success("Signed out");
    router.replace(ROUTES.login);
    router.refresh();
  }

  return (
    <aside
      className={cn(
        "flex h-full w-64 flex-col border-r border-border bg-card",
        className
      )}
    >
      <div className="flex h-16 items-center gap-2.5 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
          <CarFront className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight text-foreground">
            Lot Manager
          </p>
          <p className="truncate text-xs text-muted-foreground">
            Vehicle Coordination
          </p>
        </div>
      </div>

      <Separator />

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        {SIDEBAR_NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const isNotifications = item.href === ROUTES.notifications;

          if (!item.enabled) {
            return (
              <div
                key={item.href}
                aria-disabled="true"
                title={`Available in ${item.phaseLabel ?? "an upcoming phase"}`}
                className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground/70 select-none"
              >
                <span className="flex items-center gap-3">
                  <NavIcon name={item.icon} className="h-4 w-4 opacity-70" />
                  <span>{item.label}</span>
                </span>
                <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  {item.phaseLabel}
                </span>
              </div>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-accent text-accent-foreground"
                  : "text-slate-600 hover:bg-secondary hover:text-foreground"
              )}
            >
              <span className="flex items-center gap-3">
                <NavIcon name={item.icon} className="h-4 w-4" />
                <span>{item.label}</span>
              </span>
              {isNotifications && userContext.unreadNotificationCount > 0 ? (
                <Badge variant="default" className="px-1.5 py-0 text-[11px]">
                  {userContext.unreadNotificationCount}
                </Badge>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <Separator />

      <div className="space-y-3 p-4">
        <div className="rounded-lg bg-secondary/70 p-3">
          <p className="truncate text-sm font-medium text-foreground">
            {displayName}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {userContext.email}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge variant={userContext.isLotManager ? "default" : "secondary"}>
              {userContext.isLotManager ? "Lot Manager" : "Vehicle Owner"}
            </Badge>
            {userContext.activeLotCount > 0 ? (
              <Badge variant="outline">
                {userContext.activeLotCount}{" "}
                {userContext.activeLotCount === 1 ? "Lot" : "Lots"}
              </Badge>
            ) : null}
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={signingOut}
          onClick={handleSignOut}
          className="w-full justify-start text-slate-700"
        >
          <LogOut className="h-4 w-4" />
          <span>{signingOut ? "Signing out..." : "Sign out"}</span>
        </Button>
      </div>
    </aside>
  );
}
