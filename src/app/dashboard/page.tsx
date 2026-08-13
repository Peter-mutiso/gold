import Link from "next/link";
import { Wallet, Pickaxe, TrendingUp, ArrowUpFromLine } from "lucide-react";
import { auth } from "@/lib/auth";
import { getMyDashboardSummary } from "@/lib/services/statsService";
import { DemoBadge } from "@/components/demo-badge";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/status-badge";
import { CurrencyAmount, formatCurrencyList } from "@/components/currency-amount";
import { EmptyState } from "@/components/empty-state";
import { InvestmentCard } from "@/components/mining/investment-card";
import { EarningsChart } from "@/components/charts/earnings-chart";
import { InvestmentHistoryChart } from "@/components/charts/investment-history-chart";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function DashboardOverviewPage() {
  const session = await auth();
  const summary = await getMyDashboardSummary();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Welcome back{session?.user.name ? `, ${session.user.name.split(" ")[0]}` : ""}
          </h1>
          <p className="text-sm text-muted-foreground">
            Every figure below is demo data — no real funds are involved.
          </p>
        </div>
        <DemoBadge />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Wallet}
          label="Available balance"
          value={formatCurrencyList(summary.wallets.map((w) => ({ currency: w.currency, amount: w.balance.toString() })))}
        />
        <StatCard icon={Pickaxe} label="Total invested" value={formatCurrencyList(summary.totalInvested)} />
        <StatCard icon={TrendingUp} label="Mining earnings" value={formatCurrencyList(summary.miningEarnings)} />
        <StatCard icon={ArrowUpFromLine} label="Total withdrawn" value={formatCurrencyList(summary.totalWithdrawn)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Earnings over time</CardTitle>
            <CardDescription>Cumulative demo earnings credited to your investments.</CardDescription>
          </CardHeader>
          <CardContent>
            <EarningsChart data={summary.earningsOverTime} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Investment history</CardTitle>
            <CardDescription>Demo amounts invested per month.</CardDescription>
          </CardHeader>
          <CardContent>
            <InvestmentHistoryChart data={summary.investmentHistory} />
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold tracking-tight">Active mining</h2>
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard/my-mining">View all</Link>
          </Button>
        </div>
        {summary.activeInvestments.length === 0 ? (
          <EmptyState
            title="No active mining positions"
            description="Browse mining packages to start your first demo investment."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {summary.activeInvestments.slice(0, 3).map((inv) => (
              <InvestmentCard key={inv.id} investment={inv} />
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold tracking-tight">Recent transactions</h2>
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard/transactions">View all</Link>
          </Button>
        </div>
        {summary.recentTransactions.length === 0 ? (
          <EmptyState title="No transactions yet" />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.recentTransactions.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.type.replaceAll("_", " ")}</TableCell>
                    <TableCell>
                      <CurrencyAmount amount={t.amount.toString()} currency={t.currency} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={t.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {t.createdAt.toLocaleDateString()}
                    </TableCell>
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
