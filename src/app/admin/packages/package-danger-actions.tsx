"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { archivePackageAction, unarchivePackageAction, deletePackageAction } from "@/lib/actions/packages";
import { Button } from "@/components/ui/button";

export function PackageDangerActions({ id, isArchived }: { id: string; isArchived: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<{ error: string } | { success: true; data: unknown }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if ("error" in result) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function onDelete() {
    if (!window.confirm("Permanently delete this package? This can't be undone.")) return;
    run(() => deletePackageAction(id));
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex flex-wrap items-center gap-2">
        {isArchived ? (
          <Button size="sm" variant="outline" disabled={isPending} onClick={() => run(() => unarchivePackageAction(id))}>
            Unarchive
          </Button>
        ) : (
          <Button size="sm" variant="outline" disabled={isPending} onClick={() => run(() => archivePackageAction(id))}>
            Archive
          </Button>
        )}
        <Button size="sm" variant="destructive" disabled={isPending} onClick={onDelete}>
          Delete
        </Button>
      </div>
      {error && <span className="max-w-56 text-xs text-destructive">{error}</span>}
    </div>
  );
}
