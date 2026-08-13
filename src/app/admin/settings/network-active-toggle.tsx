"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setNetworkActiveAction } from "@/lib/actions/settings";
import { Switch } from "@/components/ui/switch";

export function NetworkActiveToggle({ id, isActive }: { id: string; isActive: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Switch
      checked={isActive}
      disabled={isPending}
      onCheckedChange={(checked) =>
        startTransition(async () => {
          await setNetworkActiveAction(id, checked);
          router.refresh();
        })
      }
    />
  );
}
