import Link from "next/link";
import { FileQuestion, Home } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";

export default function DashboardNotFound() {
  return (
    <EmptyState
      icon={<FileQuestion className="h-6 w-6" />}
      title="Record not found or access denied"
      description="This vehicle, lot, or page does not exist, or your current membership does not grant access to view it."
      action={
        <Button asChild size="sm">
          <Link href={ROUTES.dashboard}>
            <Home className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </Button>
      }
    />
  );
}
