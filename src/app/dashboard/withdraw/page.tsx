import { listMyWithdrawals } from "@/lib/services/withdrawalService";
import { listActiveCurrenciesWithNetworks } from "@/lib/services/settingsService";
import { listMyWallets } from "@/lib/services/walletService";
import { DemoBadge } from "@/components/demo-badge";
import { StatusBadge } from "@/components/status-badge";
import { CurrencyAmount } from "@/components/currency-amount";
import { EmptyState } from "@/components/empty-state";
import { WithdrawFlow } from "./withdraw-flow";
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

export default async function WithdrawPage() {
  const withdrawals = await listMyWithdrawals();
  const currencies = await listActiveCurrenciesWithNetworks();
  const wallets = await listMyWallets();

  const balances = Object.fromEntries(wallets.map((w) => [w.currency, w.balance.toString()]));

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Withdraw</h1>
        <DemoBadge label="NO REAL PAYOUTS" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Request a withdrawal</CardTitle>
          <CardDescription>
            Funds are held from your demo wallet immediately and refunded if
            an admin rejects or cancels the request. No real payout is ever
            sent.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <WithdrawFlow
            currencies={currencies.map((c) => ({
              symbol: c.symbol,
              name: c.name,
              networks: c.networks.map((n) => ({
                name: n.name,
                minWithdrawal: n.minWithdrawal?.toString() ?? null,
                maxWithdrawal: n.maxWithdrawal?.toString() ?? null,
                withdrawalFee: n.withdrawalFee.toString(),
              })),
            }))}
            balances={balances}
          />
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="font-heading text-lg font-semibold tracking-tight">Your withdrawal requests</h2>
        {withdrawals.length === 0 ? (
          <EmptyState title="No withdrawal requests yet" />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Amount</TableHead>
                  <TableHead>Fee</TableHead>
                  <TableHead>Net</TableHead>
                  <TableHead>Network</TableHead>
                  <TableHead>Destination</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Requested</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {withdrawals.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell>
                      <CurrencyAmount amount={w.amount.toString()} currency={w.currency} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      <CurrencyAmount amount={w.fee.toString()} currency={w.currency} />
                    </TableCell>
                    <TableCell>
                      <CurrencyAmount amount={w.netAmount.toString()} currency={w.currency} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">{w.network ?? "—"}</TableCell>
                    <TableCell className="max-w-32 truncate text-muted-foreground">
                      {w.destinationAddress}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={w.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {w.createdAt.toLocaleString()}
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
