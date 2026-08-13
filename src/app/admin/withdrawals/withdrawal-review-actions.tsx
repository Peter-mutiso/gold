"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  approveWithdrawalAction,
  markWithdrawalProcessingAction,
  completeWithdrawalAction,
  rejectWithdrawalAction,
  failWithdrawalAction,
  cancelWithdrawalAction,
} from "@/lib/actions/withdrawals";
import { Button } from "@/components/ui/button";

type Status = "PENDING" | "APPROVED" | "PROCESSING" | "COMPLETED" | "REJECTED" | "FAILED" | "CANCELLED";

export function WithdrawalReviewActions({ withdrawalId, status }: { withdrawalId: string; status: Status }) {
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
    run(() => fn(withdrawalId, note));
  }

  function complete() {
    const txHash = window.prompt("Mock payout reference / tx hash (optional):") ?? undefined;
    const note = window.prompt("Note for this action (optional):") ?? undefined;
    run(() => completeWithdrawalAction(withdrawalId, txHash, note));
  }

  if (status === "COMPLETED" || status === "REJECTED" || status === "FAILED" || status === "CANCELLED") {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === "PENDING" && (
        <Button size="sm" disabled={isPending} onClick={() => withNote(approveWithdrawalAction)}>
          Approve
        </Button>
      )}
      {status === "APPROVED" && (
        <Button size="sm" disabled={isPending} onClick={() => withNote(markWithdrawalProcessingAction)}>
          Start processing
        </Button>
      )}
      {status === "PROCESSING" && (
        <Button size="sm" disabled={isPending} onClick={complete}>
          Complete
        </Button>
      )}
      {status === "PROCESSING" && (
        <Button size="sm" variant="outline" disabled={isPending} onClick={() => withNote(failWithdrawalAction)}>
          Fail
        </Button>
      )}
      {(status === "PENDING" || status === "APPROVED") && (
        <Button size="sm" variant="outline" disabled={isPending} onClick={() => withNote(rejectWithdrawalAction)}>
          Reject
        </Button>
      )}
      {(status === "PENDING" || status === "APPROVED") && (
        <Button size="sm" variant="outline" disabled={isPending} onClick={() => withNote(cancelWithdrawalAction)}>
          Cancel
        </Button>
      )}
      {error && <span className="text-xs text-destructive">{error}</span>}
    </div>
  );
}
