import Link from "next/link";
import { listAllInvestments } from "@/lib/services/investmentService";
import { DemoBadge } from "@/components/demo-badge";
import { StatusBadge } from "@/components/status-badge";
import { CurrencyAmount } from "@/components/currency-amount";
import { EmptyState } from "@/components/empty-state";
import { AdminFilterBar } from "@/components/admin/filter-bar";
import { CreditEarningDialog } from "./credit-earning-dialog";
import { RunEarningButton } from "./run-earning-button";
import { RunEarningsCycleButton } from "./run-earnings-cycle-button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

type Status = "ACTIVE" | "COMPLETED" | "CANCELLED";

export default async function AdminInvestmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const params = await searchParams;
  const investments = await listAllInvestments({
    search: params.q,
    status: (params.status as Status) || undefined,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Investments</h1>
        <div className="flex items-center gap-3">
          <DemoBadge />
          <RunEarningsCycleButton />
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        &ldquo;Run earning&rdquo; and &ldquo;Run demo earnings cycle&rdquo; use each package&apos;s configured
        demo calculation method (set on the package) — the amount is always server-computed, never typed in.
        &ldquo;Credit earning&rdquo; is a separate free-typed manual override.
      </p>

      <AdminFilterBar
        action="/admin/investments"
        searchPlaceholder="Search investor, email, or package…"
        searchDefault={params.q}
        filters={[
          {
            name: "status",
            label: "Status",
            value: params.status,
            options: [
              { label: "Active", value: "ACTIVE" },
              { label: "Completed", value: "COMPLETED" },
              { label: "Cancelled", value: "CANCELLED" },
            ],
          },
        ]}
      />

      {investments.length === 0 ? (
        <EmptyState title="No investments match these filters" />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Investor</TableHead>
                <TableHead>Package</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Earned</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {investments.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell>
                    <Link href={`/admin/users/${inv.user.id}`} className="font-medium underline-offset-4 hover:underline">
                      {inv.user.name ?? "—"}
                    </Link>
                    <div className="text-xs text-muted-foreground">{inv.user.email}</div>
                  </TableCell>
                  <TableCell>{inv.package.name}</TableCell>
                  <TableCell>
                    <CurrencyAmount amount={inv.amount.toString()} currency={inv.currency} />
                  </TableCell>
                  <TableCell>
                    <CurrencyAmount amount={inv.totalEarned.toString()} currency={inv.currency} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={inv.status} />
                  </TableCell>
                  <TableCell>
                    {inv.status === "ACTIVE" && (
                      <div className="flex flex-wrap items-start gap-2">
                        <RunEarningButton investmentId={inv.id} />
                        <CreditEarningDialog investmentId={inv.id} currency={inv.currency} />
                      </div>
                    )}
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
