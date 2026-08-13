"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  updateUserRoleAction,
  updateUserStatusAction,
  updateKycStatusAction,
} from "@/lib/actions/users";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Role = "USER" | "ADMIN";
type Status = "ACTIVE" | "SUSPENDED";
type Kyc = "NOT_SUBMITTED" | "PENDING" | "APPROVED" | "REJECTED";

export function UserRowActions({
  userId,
  role,
  status,
  kycStatus,
  isSelf,
}: {
  userId: string;
  role: Role;
  status: Status;
  kycStatus: Kyc;
  isSelf: boolean;
}) {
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

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={role}
        disabled={isPending || isSelf}
        onValueChange={(value) => run(() => updateUserRoleAction({ userId, role: value as Role }))}
      >
        <SelectTrigger className="w-28">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="USER">USER</SelectItem>
          <SelectItem value="ADMIN">ADMIN</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={status}
        disabled={isPending || isSelf}
        onValueChange={(value) =>
          run(() => updateUserStatusAction({ userId, status: value as Status }))
        }
      >
        <SelectTrigger className="w-32">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ACTIVE">ACTIVE</SelectItem>
          <SelectItem value="SUSPENDED">SUSPENDED</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={kycStatus}
        disabled={isPending}
        onValueChange={(value) =>
          run(() => updateKycStatusAction({ userId, kycStatus: value as Kyc }))
        }
      >
        <SelectTrigger className="w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="NOT_SUBMITTED">NOT SUBMITTED</SelectItem>
          <SelectItem value="PENDING">PENDING</SelectItem>
          <SelectItem value="APPROVED">APPROVED</SelectItem>
          <SelectItem value="REJECTED">REJECTED</SelectItem>
        </SelectContent>
      </Select>

      {error && <span className="text-xs text-destructive">{error}</span>}
    </div>
  );
}
