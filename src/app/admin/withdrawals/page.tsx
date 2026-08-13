import Link from "next/link";
import { listAllWithdrawals } from "@/lib/services/withdrawalService";
import { DemoBadge } from "@/components/demo-badge";
import { StatusBadge } from "@/components/status-badge";
import { CurrencyAmount } from "@/components/currency-amount";
import { EmptyState } from "@/components/empty-state";
import { AdminFilterBar } from "@/components/admin/filter-bar";
import { WithdrawalReviewActions } from "./withdrawal-review-actions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

type Status = "PENDING" | "APPROVED" | "PROCESSING" | "COMPLETED" | "REJECTED" | "FAILED" | "CANCELLED";

export default async function AdminWithdrawalsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const params = await searchParams;
  const withdrawals = await listAllWithdrawals({
    search: params.q,
    status: (params.status as Status) || undefined,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Withdrawal requests</h1>
        <DemoBadge label="NO REAL PAYOUTS" />
      </div>

      <AdminFilterBar
        action="/admin/withdrawals"
        searchPlaceholder="Search user, email, address, or tx hash…"
        searchDefault={params.q}
        filters={[
          {
            name: "status",
            label: "Status",
            value: params.status,
            options: [
              { label: "Pending", value: "PENDING" },
              { label: "Approved", value: "APPROVED" },
              { label: "Processing", value: "PROCESSING" },
              { label: "Completed", value: "COMPLETED" },
              { label: "Rejected", value: "REJECTED" },
              { label: "Failed", value: "FAILED" },
              { label: "Cancelled", value: "CANCELLED" },
            ],
          },
        ]}
      />

      {withdrawals.length === 0 ? (
        <EmptyState title="No withdrawal requests match these filters" />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Net</TableHead>
                <TableHead>Network</TableHead>
                <TableHead>Destination</TableHead>
                <TableHead>Tx hash</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Requested</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {withdrawals.map((w) => (
                <TableRow key={w.id}>
                  <TableCell>
                    <Link href={`/admin/users/${w.user.id}`} className="font-medium underline-offset-4 hover:underline">
                      {w.user.name ?? "—"}
                    </Link>
                    <div className="text-xs text-muted-foreground">{w.user.email}</div>
                  </TableCell>
                  <TableCell>
                    <CurrencyAmount amount={w.amount.toString()} currency={w.currency} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    <CurrencyAmount amount={w.netAmount.toString()} currency={w.currency} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{w.network ?? "—"}</TableCell>
                  <TableCell className="max-w-32 truncate text-muted-foreground">
                    {w.destinationAddress}
                  </TableCell>
                  <TableCell className="max-w-28 truncate font-mono text-xs text-muted-foreground">
                    {w.txHash ?? "—"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={w.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {w.createdAt.toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <WithdrawalReviewActions withdrawalId={w.id} status={w.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
