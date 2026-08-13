import Link from "next/link";
import { Wallet as WalletIcon, ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { getMyWalletSummary } from "@/lib/services/statsService";
import { listMyTransactions } from "@/lib/services/transactionService";
import { DemoBadge } from "@/components/demo-badge";
import { StatusBadge } from "@/components/status-badge";
import { StatCard } from "@/components/stat-card";
import { CurrencyAmount, formatCurrencyList } from "@/components/currency-amount";
import { EmptyState } from "@/components/empty-state";
import { CopyButton } from "@/components/copy-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function WalletPage() {
  const summary = await getMyWalletSummary();
  const recentTransactions = await listMyTransactions({ take: 8 });

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Wallet</h1>
        <DemoBadge label="NO REAL FUNDS" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={WalletIcon}
          label="Available balance"
          value={formatCurrencyList(
            summary.wallets.map((w) => ({ currency: w.currency, amount: w.balance.toString() })),
          )}
        />
        <StatCard icon={ArrowDownToLine} label="Total deposited" value={formatCurrencyList(summary.totalDeposited)} />
        <StatCard icon={ArrowUpFromLine} label="Total withdrawn" value={formatCurrencyList(summary.totalWithdrawn)} />
      </div>

      <div className="flex gap-3">
        <Button asChild>
          <Link href="/dashboard/deposit">Deposit</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard/withdraw">Withdraw</Link>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-heading text-lg font-semibold tracking-tight">Your deposit addresses</h2>
          {summary.addresses.length === 0 ? (
            <EmptyState
              icon={WalletIcon}
              title="No addresses yet"
              description="Start a deposit to generate your first demo address."
            >
              <Button asChild size="sm" className="mt-4">
                <Link href="/dashboard/deposit">Get a deposit address</Link>
              </Button>
            </EmptyState>
          ) : (
            <div className="space-y-2">
              {summary.addresses.map((addr) => (
                <Card key={addr.id}>
                  <CardContent className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        {addr.currency} <span className="text-muted-foreground">· {addr.network}</span>
                      </p>
                      <p className="truncate font-mono text-xs text-muted-foreground">{addr.address}</p>
                    </div>
                    <CopyButton value={addr.address} />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="font-heading text-lg font-semibold tracking-tight">Supported currencies</h2>
          {summary.supportedCurrencies.length === 0 ? (
            <EmptyState title="No currencies active yet" />
          ) : (
            <Card>
              <CardContent className="flex flex-wrap gap-2 py-4">
                {summary.supportedCurrencies.map((c) => (
                  <Badge key={c.id} variant="outline">
                    {c.symbol} · {c.name}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading text-lg font-semibold tracking-tight">Transaction history</h2>
            <CardDescription>Deposits, withdrawals, investments, and earnings.</CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard/transactions">View all</Link>
          </Button>
        </div>
        {recentTransactions.length === 0 ? (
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
                {recentTransactions.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.type.replaceAll("_", " ")}</TableCell>
                    <TableCell>
                      <CurrencyAmount amount={t.amount.toString()} currency={t.currency} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={t.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {t.createdAt.toLocaleString()}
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
