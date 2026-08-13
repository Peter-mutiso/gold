import Link from "next/link";
import { listAllTransactions } from "@/lib/services/transactionService";
import { DemoBadge } from "@/components/demo-badge";
import { StatusBadge } from "@/components/status-badge";
import { CurrencyAmount } from "@/components/currency-amount";
import { EmptyState } from "@/components/empty-state";
import { AdminFilterBar } from "@/components/admin/filter-bar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

type TxType = "DEPOSIT" | "WITHDRAWAL" | "INVESTMENT" | "EARNING" | "ADJUSTMENT" | "REFERRAL_BONUS";
type TxStatus = "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED";

export default async function AdminTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string; status?: string }>;
}) {
  const params = await searchParams;
  const transactions = await listAllTransactions({
    search: params.q,
    type: (params.type as TxType) || undefined,
    status: (params.status as TxStatus) || undefined,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Transactions</h1>
        <DemoBadge />
      </div>
      <p className="text-sm text-muted-foreground">
        The full ledger — every deposit, withdrawal, investment, earning, and
        adjustment ever recorded, across every user. Deposits, withdrawals,
        and earnings are reviewed from their own pages; this is the
        read-only combined view.
      </p>

      <AdminFilterBar
        action="/admin/transactions"
        searchPlaceholder="Search user, email, or note…"
        searchDefault={params.q}
        filters={[
          {
            name: "type",
            label: "Type",
            value: params.type,
            options: [
              { label: "Deposit", value: "DEPOSIT" },
              { label: "Withdrawal", value: "WITHDRAWAL" },
              { label: "Investment", value: "INVESTMENT" },
              { label: "Earning", value: "EARNING" },
              { label: "Adjustment", value: "ADJUSTMENT" },
              { label: "Referral bonus", value: "REFERRAL_BONUS" },
            ],
          },
          {
            name: "status",
            label: "Status",
            value: params.status,
            options: [
              { label: "Pending", value: "PENDING" },
              { label: "Approved", value: "APPROVED" },
              { label: "Rejected", value: "REJECTED" },
              { label: "Completed", value: "COMPLETED" },
            ],
          },
        ]}
      />

      {transactions.length === 0 ? (
        <EmptyState title="No transactions match these filters" />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Note</TableHead>
                <TableHead>When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <Link href={`/admin/users/${t.user.id}`} className="font-medium underline-offset-4 hover:underline">
                      {t.user.name ?? "—"}
                    </Link>
                    <div className="text-xs text-muted-foreground">{t.user.email}</div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{t.type}</TableCell>
                  <TableCell>
                    <CurrencyAmount amount={t.amount.toString()} currency={t.currency} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={t.status} />
                  </TableCell>
                  <TableCell className="max-w-64 truncate text-muted-foreground" title={t.note ?? undefined}>
                    {t.note ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{t.createdAt.toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
