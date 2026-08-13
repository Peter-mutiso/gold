"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  markDepositConfirmingAction,
  completeDepositAction,
  failDepositAction,
  cancelDepositAction,
} from "@/lib/actions/deposits";
import { Button } from "@/components/ui/button";

export function DepositReviewActions({
  depositId,
  status,
}: {
  depositId: string;
  status: "PENDING" | "CONFIRMING" | "COMPLETED" | "FAILED" | "CANCELLED";
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<{ error: string } | { success: true; data: unknown }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if ("error" in result) setError(result.error);
      else router.refresh();
    });
  }

  function withNote(fn: (id: string, note?: string) => Promise<{ error: string } | { success: true; data: unknown }>) {
    const note = window.prompt("Note for this action (optional):") ?? undefined;
    run(() => fn(depositId, note));
  }

  if (status === "COMPLETED" || status === "FAILED" || status === "CANCELLED") {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === "PENDING" && (
        <Button size="sm" variant="outline" disabled={isPending} onClick={() => withNote(markDepositConfirmingAction)}>
          Mark confirming
        </Button>
      )}
      <Button size="sm" disabled={isPending} onClick={() => withNote(completeDepositAction)}>
        Complete
      </Button>
      <Button size="sm" variant="outline" disabled={isPending} onClick={() => withNote(failDepositAction)}>
        Fail
      </Button>
      <Button size="sm" variant="outline" disabled={isPending} onClick={() => withNote(cancelDepositAction)}>
        Cancel
      </Button>
      {error && <span className="text-xs text-destructive">{error}</span>}
    </div>
  );
}
