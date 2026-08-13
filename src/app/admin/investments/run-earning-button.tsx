"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { runEarningForInvestmentAction } from "@/lib/actions/earnings";
import { Button } from "@/components/ui/button";

/** Triggers one engine-computed earnings run for a single investment — the amount is always server-computed, never typed in here. */
export function RunEarningButton({ investmentId }: { investmentId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function run() {
    setMessage(null);
    startTransition(async () => {
      const result = await runEarningForInvestmentAction(investmentId);
      if ("error" in result) {
        setMessage(result.error);
        return;
      }
      const data = result.data;
      setMessage(data.credited ? `Credited ${data.earning.amount} ${data.earning.currency}.` : data.reason);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button size="sm" variant="outline" disabled={isPending} onClick={run}>
        {isPending ? "Running…" : "Run earning"}
      </Button>
      {message && <span className="max-w-48 text-xs text-muted-foreground">{message}</span>}
    </div>
  );
}
