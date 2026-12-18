"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, CarFront, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ROUTES, SIDEBAR_NAV_ITEMS } from "@/lib/constants/routes";
import { cn } from "@/lib/utils/cn";
import type { UserContext } from "@/types/app.types";
import { AppSidebar } from "./app-sidebar";
import { NavIcon } from "./nav-icon";
import { UserMenu } from "./user-menu";

interface MobileNavigationProps {
  userContext: UserContext;
}

export function MobileNavigation({ userContext }: MobileNavigationProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const bottomItems = SIDEBAR_NAV_ITEMS.filter((item) => item.mobilePrimary);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0">
              <SheetHeader className="sr-only">
                <SheetTitle>Navigation</SheetTitle>
                <SheetDescription>Application navigation menu</SheetDescription>
              </SheetHeader>
              <AppSidebar
                userContext={userContext}
                onNavigate={() => setOpen(false)}
                className="w-full border-r-0"
              />
            </SheetContent>
          </Sheet>

          <Link href={ROUTES.dashboard} className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <CarFront className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-foreground">
              Lot Manager
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            href={ROUTES.notifications}
            aria-label="View notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            title={
              userContext.unreadNotificationCount > 0
                ? `${userContext.unreadNotificationCount} unread notifications`
                : "Notifications"
            }
          >
            <Bell className="h-4 w-4" />
            {userContext.unreadNotificationCount > 0 ? (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                {userContext.unreadNotificationCount > 9
                  ? "9+"
                  : userContext.unreadNotificationCount}
              </span>
            ) : null}
          </Link>
          <UserMenu userContext={userContext} />
        </div>
      </header>

      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur lg:hidden"
      >
        <div className="grid grid-cols-5">
          {bottomItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

            if (!item.enabled) {
              return (
                <div
                  key={item.href}
                  aria-disabled="true"
                  className="flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium text-muted-foreground/60 select-none"
                >
                  <NavIcon name={item.icon} className="h-4 w-4" />
                  <span className="truncate">{item.label.replace("My ", "")}</span>
                </div>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <NavIcon name={item.icon} className="h-4 w-4" />
                <span className="truncate">{item.label.replace("My ", "")}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
