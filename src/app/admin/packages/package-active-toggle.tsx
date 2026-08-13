"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setPackageActiveAction } from "@/lib/actions/packages";
import { Switch } from "@/components/ui/switch";

export function PackageActiveToggle({
  id,
  isActive,
  isArchived,
}: {
  id: string;
  isActive: boolean;
  isArchived?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-1">
      <Switch
        checked={isActive}
        disabled={isPending || isArchived}
        title={isArchived ? "Unarchive this package first" : undefined}
        onCheckedChange={(checked) =>
          startTransition(async () => {
            setError(null);
            const result = await setPackageActiveAction(id, checked);
            if ("error" in result) setError(result.error);
            router.refresh();
          })
        }
      />
      {error && <span className="max-w-40 text-xs text-destructive">{error}</span>}
    </div>
  );
}
