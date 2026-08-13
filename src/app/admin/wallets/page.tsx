import Link from "next/link";
import { listAllWallets } from "@/lib/services/walletService";
import { listActiveCurrencies } from "@/lib/services/settingsService";
import { DemoBadge } from "@/components/demo-badge";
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

export default async function AdminWalletsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; currency?: string }>;
}) {
  const params = await searchParams;
  const [wallets, currencies] = await Promise.all([
    listAllWallets({ search: params.q, currency: params.currency || undefined }),
    listActiveCurrencies(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Wallets</h1>
        <DemoBadge label="DEMO BALANCES" />
      </div>
      <p className="text-sm text-muted-foreground">
        Every user&apos;s demo wallet balance, per currency. Balances only
        change through the deposit, withdrawal, investment, and earning
        flows — there is no direct-edit control here.
      </p>

      <AdminFilterBar
        action="/admin/wallets"
        searchPlaceholder="Search user or email…"
        searchDefault={params.q}
        filters={[
          {
            name: "currency",
            label: "Currency",
            value: params.currency,
            options: currencies.map((c) => ({ label: c.symbol, value: c.symbol })),
          },
        ]}
      />

      {wallets.length === 0 ? (
        <EmptyState title="No wallets match these filters" />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Currency</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead>Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {wallets.map((w) => (
                <TableRow key={w.id}>
                  <TableCell>
                    <Link href={`/admin/users/${w.user.id}`} className="font-medium underline-offset-4 hover:underline">
                      {w.user.name ?? "—"}
                    </Link>
                    <div className="text-xs text-muted-foreground">{w.user.email}</div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{w.currency}</TableCell>
                  <TableCell>
                    <CurrencyAmount amount={w.balance.toString()} currency={w.currency} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{w.updatedAt.toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
