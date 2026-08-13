import Link from "next/link";
import { Users, Pickaxe, ArrowDownToLine, ArrowUpFromLine, TrendingUp, Package } from "lucide-react";
import { getAdminOverviewStats } from "@/lib/services/statsService";
import { DemoBadge } from "@/components/demo-badge";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/status-badge";
import { CurrencyAmount, formatCurrencyList } from "@/components/currency-amount";
import { EmptyState } from "@/components/empty-state";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const stats = await getAdminOverviewStats();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Admin overview</h1>
        <DemoBadge />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Total users" value={stats.userCount} />
        <StatCard icon={Pickaxe} label="Active investments" value={stats.activeInvestments} />
        <StatCard icon={ArrowDownToLine} label="Total deposited" value={formatCurrencyList(stats.totalDeposited)} />
        <StatCard icon={Package} label="Total invested" value={formatCurrencyList(stats.totalInvested)} />
        <StatCard
          icon={ArrowUpFromLine}
          label="Pending withdrawals"
          value={stats.pendingWithdrawals}
          hint={stats.pendingDeposits > 0 ? `${stats.pendingDeposits} pending deposit(s) too` : undefined}
        />
        <StatCard icon={TrendingUp} label="Total earnings" value={formatCurrencyList(stats.totalEarnings)} />
        <StatCard icon={Package} label="Active packages" value={stats.activePackages} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Platform status</CardTitle>
          <CardDescription>
            Mining packages, currencies, and financial rules are not
            finalized. Everything above is running in demo mode — no real
            money moves anywhere in this platform.
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold tracking-tight">Recent transactions</h2>
          <Link href="/admin/transactions" className="text-sm text-primary underline underline-offset-4">
            View all
          </Link>
        </div>
        {stats.recentTransactions.length === 0 ? (
          <EmptyState title="No transactions yet" />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.recentTransactions.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <div className="font-medium">{t.user.name ?? "—"}</div>
                      <div className="text-xs text-muted-foreground">{t.user.email}</div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{t.type}</TableCell>
                    <TableCell>
                      <CurrencyAmount amount={t.amount.toString()} currency={t.currency} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={t.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">{t.createdAt.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
