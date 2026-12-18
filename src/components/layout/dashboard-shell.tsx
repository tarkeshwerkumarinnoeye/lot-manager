import * as React from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { ROUTES } from "@/lib/constants/routes";
import type { UserContext } from "@/types/app.types";
import { AppSidebar } from "./app-sidebar";
import { MobileNavigation } from "./mobile-navigation";
import { UserMenu } from "./user-menu";

interface DashboardShellProps {
  userContext: UserContext;
  children: React.ReactNode;
}

export function DashboardShell({ userContext, children }: DashboardShellProps) {
  return (
    <div className="min-h-screen bg-background">
      <div className="flex min-h-screen">
        <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
          <AppSidebar userContext={userContext} />
        </div>

        <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
          <MobileNavigation userContext={userContext} />

          <header className="sticky top-0 z-20 hidden h-16 items-center justify-between border-b border-border bg-card/95 px-8 backdrop-blur lg:flex">
            <div className="text-sm text-muted-foreground">
              Vehicle Lot Management System
            </div>
            <div className="flex items-center gap-3">
              <Link
                href={ROUTES.notifications}
                aria-label="View notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                title={
                  userContext.unreadNotificationCount > 0
                    ? `${userContext.unreadNotificationCount} unread notifications`
                    : "Notifications"
                }
              >
                <Bell className="h-4 w-4" />
                {userContext.unreadNotificationCount > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                    {userContext.unreadNotificationCount > 9
                      ? "9+"
                      : userContext.unreadNotificationCount}
                  </span>
                ) : null}
              </Link>
              <UserMenu userContext={userContext} />
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
