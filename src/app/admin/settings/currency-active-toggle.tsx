"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setCurrencyActiveAction } from "@/lib/actions/settings";
import { Switch } from "@/components/ui/switch";

export function CurrencyActiveToggle({ id, isActive }: { id: string; isActive: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Switch
      checked={isActive}
      disabled={isPending}
      onCheckedChange={(checked) =>
        startTransition(async () => {
          await setCurrencyActiveAction(id, checked);
          router.refresh();
        })
      }
    />
  );
}
