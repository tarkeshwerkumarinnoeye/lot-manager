import * as React from "react";
import { AlertTriangle, CarFront } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isSupabaseConfigured = Boolean(getSupabasePublicConfig());

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <CarFront className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Vehicle Lot Manager
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Simple, conflict-free vehicle availability &amp; booking coordination
          </p>
        </div>

        {!isSupabaseConfigured ? (
          <Alert variant="warning">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Supabase configuration needed</AlertTitle>
            <AlertDescription>
              Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
              <code>.env.local</code> and restart the dev server to enable
              authentication.
            </AlertDescription>
          </Alert>
        ) : null}

        {children}
      </div>
    </div>
  );
}
