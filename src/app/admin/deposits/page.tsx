import Link from "next/link";
import { listAllDeposits } from "@/lib/services/depositService";
import { DemoBadge } from "@/components/demo-badge";
import { StatusBadge } from "@/components/status-badge";
import { CurrencyAmount } from "@/components/currency-amount";
import { EmptyState } from "@/components/empty-state";
import { AdminFilterBar } from "@/components/admin/filter-bar";
import { DepositReviewActions } from "./deposit-review-actions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

type Status = "PENDING" | "CONFIRMING" | "COMPLETED" | "FAILED" | "CANCELLED";

export default async function AdminDepositsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const params = await searchParams;
  const deposits = await listAllDeposits({
    search: params.q,
    status: (params.status as Status) || undefined,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Deposit requests</h1>
        <DemoBadge label="NO REAL TRANSFERS" />
      </div>

      <AdminFilterBar
        action="/admin/deposits"
        searchPlaceholder="Search user, email, or tx hash…"
        searchDefault={params.q}
        filters={[
          {
            name: "status",
            label: "Status",
            value: params.status,
            options: [
              { label: "Pending", value: "PENDING" },
              { label: "Confirming", value: "CONFIRMING" },
              { label: "Completed", value: "COMPLETED" },
              { label: "Failed", value: "FAILED" },
              { label: "Cancelled", value: "CANCELLED" },
            ],
          },
        ]}
      />

      {deposits.length === 0 ? (
        <EmptyState title="No deposit requests match these filters" />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Network</TableHead>
                <TableHead>Tx hash</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Requested</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {deposits.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>
                    <Link href={`/admin/users/${d.user.id}`} className="font-medium underline-offset-4 hover:underline">
                      {d.user.name ?? "—"}
                    </Link>
                    <div className="text-xs text-muted-foreground">{d.user.email}</div>
                  </TableCell>
                  <TableCell>
                    <CurrencyAmount amount={d.amount.toString()} currency={d.currency} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{d.network ?? "—"}</TableCell>
                  <TableCell className="max-w-32 truncate font-mono text-xs text-muted-foreground">
                    {d.txHash ?? "—"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={d.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {d.createdAt.toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <DepositReviewActions depositId={d.id} status={d.status} />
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
