import { listMyDeposits } from "@/lib/services/depositService";
import { listActiveCurrenciesWithNetworks } from "@/lib/services/settingsService";
import { DemoBadge } from "@/components/demo-badge";
import { StatusBadge } from "@/components/status-badge";
import { CurrencyAmount } from "@/components/currency-amount";
import { EmptyState } from "@/components/empty-state";
import { DepositFlow } from "./deposit-flow";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function DepositPage() {
  const deposits = await listMyDeposits();
  const currencies = await listActiveCurrenciesWithNetworks();

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Deposit</h1>
        <DemoBadge label="NO REAL TRANSFERS" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Get a deposit address</CardTitle>
          <CardDescription>
            This is a demo credit workflow — no real cryptocurrency is
            received, verified, or monitored. An admin reviews every claim
            manually before your wallet is credited.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DepositFlow
            currencies={currencies.map((c) => ({
              symbol: c.symbol,
              name: c.name,
              networks: c.networks.map((n) => ({ name: n.name })),
            }))}
          />
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="font-heading text-lg font-semibold tracking-tight">Your deposits</h2>
        {deposits.length === 0 ? (
          <EmptyState title="No deposits yet" />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Amount</TableHead>
                  <TableHead>Network</TableHead>
                  <TableHead>Tx hash</TableHead>
                  <TableHead>Confirmations</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Requested</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deposits.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>
                      <CurrencyAmount amount={d.amount.toString()} currency={d.currency} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">{d.network ?? "—"}</TableCell>
                    <TableCell className="max-w-32 truncate font-mono text-xs text-muted-foreground">
                      {d.txHash ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{d.confirmations}</TableCell>
                    <TableCell>
                      <StatusBadge status={d.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {d.createdAt.toLocaleString()}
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
