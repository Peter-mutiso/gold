"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { runEarningsCycleAction } from "@/lib/actions/earnings";
import { Button } from "@/components/ui/button";

/** Runs the earnings engine once across every active investment — same server-computed calculation as RunEarningButton, just batched. */
export function RunEarningsCycleButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [summary, setSummary] = useState<string | null>(null);

  function run() {
    setSummary(null);
    startTransition(async () => {
      const result = await runEarningsCycleAction();
      if ("error" in result) {
        setSummary(result.error);
        return;
      }
      const credited = result.data.filter((r) => r.credited).length;
      setSummary(`${credited} of ${result.data.length} active investment(s) credited this pass.`);
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-3">
      <Button size="sm" disabled={isPending} onClick={run}>
        {isPending ? "Running cycle…" : "Run demo earnings cycle"}
      </Button>
      {summary && <span className="text-xs text-muted-foreground">{summary}</span>}
    </div>
  );
}
