import { TrendingUp, Coins, CalendarClock } from "lucide-react";
import { listMyEarnings } from "@/lib/services/earningService";
import { DemoBadge } from "@/components/demo-badge";
import { CurrencyAmount, formatCurrencyList } from "@/components/currency-amount";
import { EmptyState } from "@/components/empty-state";
import { StatCard } from "@/components/stat-card";
import { EarningsChart } from "@/components/charts/earnings-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ZERO_MONEY } from "@/lib/money";
import { Prisma } from "@/generated/prisma/client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function EarningsPage() {
  const earnings = await listMyEarnings();

  // Exact Decimal summation per currency — converted to a string only at
  // the very end, for display via formatCurrencyList. Summing in float
  // space here would mean the one number on this page a user is most
  // likely to actually check against their own arithmetic is the one
  // most exposed to accumulated floating-point error.
  const totalsByCurrency = new Map<string, Prisma.Decimal>();
  for (const e of earnings) {
    totalsByCurrency.set(e.currency, (totalsByCurrency.get(e.currency) ?? ZERO_MONEY).plus(e.amount));
  }
  const totals = Array.from(totalsByCurrency.entries()).map(([currency, amount]) => ({
    currency,
    amount: amount.toString(),
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Earnings</h1>
          <p className="text-sm text-muted-foreground">
            Demo earnings credited by an admin against your active investments.
          </p>
        </div>
        <DemoBadge />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={TrendingUp} label="Total earned" value={formatCurrencyList(totals)} />
        <StatCard icon={Coins} label="Earning events" value={earnings.length} />
        <StatCard
          icon={CalendarClock}
          label="Most recent"
          value={earnings.length > 0 ? earnings[0].createdAt.toLocaleDateString() : "—"}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Earnings over time</CardTitle>
          <CardDescription>Cumulative demo earnings across all investments.</CardDescription>
        </CardHeader>
        <CardContent>
          <EarningsChart
            data={earnings.map((e) => ({ date: e.createdAt.toISOString(), amount: e.amount.toNumber() }))}
          />
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="font-heading text-lg font-semibold tracking-tight">Earning history</h2>
        {earnings.length === 0 ? (
          <EmptyState
            icon={TrendingUp}
            title="No earnings yet"
            description="When an admin credits a demo earning to one of your investments, it shows up here."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Package</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Note</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {earnings.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">{e.investment.package.name}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{e.method.replaceAll("_", " ")}</TableCell>
                    <TableCell>
                      <CurrencyAmount amount={e.amount.toString()} currency={e.currency} />
                    </TableCell>
                    <TableCell className="max-w-64 truncate text-muted-foreground">
                      {e.note ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {e.createdAt.toLocaleString()}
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
