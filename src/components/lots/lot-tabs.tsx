"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils/cn";

interface LotTabsProps {
  lotId: string;
  isManager: boolean;
}

interface TabDef {
  label: string;
  href: string;
  enabled: boolean;
  phaseLabel?: string;
  exact?: boolean;
  managerOnly?: boolean;
}

export function LotTabs({ lotId, isManager }: LotTabsProps) {
  const pathname = usePathname();

  const tabs: TabDef[] = [
    {
      label: "Overview",
      href: ROUTES.lotDetail(lotId),
      enabled: true,
      exact: true,
    },
    {
      label: "Vehicles",
      href: ROUTES.lotVehicles(lotId),
      enabled: true,
    },
    {
      label: "Members",
      href: ROUTES.lotMembers(lotId),
      enabled: true,
    },
    {
      label: "Bookings",
      href: `${ROUTES.lotDetail(lotId)}/bookings`,
      enabled: false,
      phaseLabel: "Phase 4",
    },
    {
      label: "Availability",
      href: `${ROUTES.lotDetail(lotId)}/availability`,
      enabled: false,
      phaseLabel: "Phase 5",
    },
    {
      label: "Settings",
      href: `${ROUTES.lotDetail(lotId)}/settings`,
      enabled: false,
      phaseLabel: "Phase 6",
      managerOnly: true,
    },
  ];

  const visibleTabs = tabs.filter((tab) => !tab.managerOnly || isManager);

  return (
    <div className="overflow-x-auto border-b border-border">
      <nav
        className="flex min-w-max items-center gap-1"
        aria-label="Lot sections"
      >
        {visibleTabs.map((tab) => {
          const isActive = tab.exact
            ? pathname === tab.href
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);

          if (!tab.enabled) {
            return (
              <span
                key={tab.href}
                aria-disabled="true"
                title={`Available in ${tab.phaseLabel ?? "an upcoming phase"}`}
                className="inline-flex items-center gap-1.5 border-b-2 border-transparent px-3.5 py-2.5 text-sm font-medium text-muted-foreground/60 select-none"
              >
                {tab.label}
                <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px]">
                  {tab.phaseLabel}
                </span>
              </span>
            );
          }

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "inline-flex items-center border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:border-slate-300 hover:text-foreground"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
