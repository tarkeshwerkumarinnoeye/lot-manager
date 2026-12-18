"use client";

import Link from "next/link";
import { Home, RefreshCw } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";

interface DashboardErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function DashboardError({ reset }: DashboardErrorProps) {
  return (
    <ErrorState
      title="Unable to load this screen"
      message="An unexpected error occurred while loading your data. Please try again or return to the dashboard."
      action={
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={reset}>
            <RefreshCw className="h-4 w-4" />
            Try again
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={ROUTES.dashboard}>
              <Home className="h-4 w-4" />
              Back to Dashboard
            </Link>
          </Button>
        </div>
      }
    />
  );
}
