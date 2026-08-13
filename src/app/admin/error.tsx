"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="max-w-md">
        <CardHeader className="items-center text-center">
          <AlertTriangle className="mb-2 size-8 text-destructive" aria-hidden="true" />
          <CardTitle>Something went wrong</CardTitle>
          <CardDescription>
            This page hit an unexpected error. No admin action was applied — try again, or head
            back to the overview.
            {error.digest && (
              <span className="mt-2 block font-mono text-xs text-muted-foreground">
                Reference: {error.digest}
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center gap-3">
          <Button variant="outline" asChild>
            <a href="/admin">Back to overview</a>
          </Button>
          <Button onClick={reset}>Try again</Button>
        </CardContent>
      </Card>
    </div>
  );
}
