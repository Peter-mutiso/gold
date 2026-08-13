"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { upsertSettingAction } from "@/lib/actions/settings";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export function DemoModeToggle({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-3">
      <Switch
        id="demoMode"
        checked={enabled}
        disabled={isPending}
        onCheckedChange={(checked) =>
          startTransition(async () => {
            await upsertSettingAction(
              "demoMode",
              checked,
              "When true, the platform blocks any real-money flows.",
            );
            router.refresh();
          })
        }
      />
      <Label htmlFor="demoMode">Demo mode enabled</Label>
    </div>
  );
}
