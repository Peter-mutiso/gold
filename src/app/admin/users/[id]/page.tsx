import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserById } from "@/lib/services/userService";
import { listAllInvestments } from "@/lib/services/investmentService";
import { listAllDeposits } from "@/lib/services/depositService";
import { listAllWithdrawals } from "@/lib/services/withdrawalService";
import { NotFoundError } from "@/lib/errors";
import { DemoBadge } from "@/components/demo-badge";
import { StatusBadge } from "@/components/status-badge";
import { CurrencyAmount } from "@/components/currency-amount";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { UserRowActions } from "../user-row-actions";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();

  let user;
  try {
    user = await getUserById(id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }

  const [investments, deposits, withdrawals] = await Promise.all([
    listAllInvestments({ userId: id }),
    listAllDeposits({ userId: id }),
    listAllWithdrawals({ userId: id }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/users" className="text-sm text-muted-foreground underline underline-offset-4">
            ← All users
          </Link>
          <h1 className="font-heading mt-1 text-2xl font-semibold tracking-tight">
            {user.name ?? "Unnamed user"}
          </h1>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>
        <DemoBadge />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={user.role} />
            <StatusBadge status={user.status} />
            <StatusBadge status={user.kycStatus} />
            <span className="text-sm text-muted-foreground">
              Joined {user.createdAt.toLocaleDateString()}
            </span>
          </div>
          <UserRowActions
            userId={user.id}
            role={user.role}
            status={user.status}
            kycStatus={user.kycStatus}
            isSelf={user.id === session?.user.id}
          />
          {user.profile && (
            <dl className="grid gap-3 border-t pt-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-muted-foreground">Phone</dt>
                <dd>{user.profile.phone ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Country</dt>
                <dd>{user.profile.country ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Address</dt>
                <dd>{user.profile.address ?? "—"}</dd>
              </div>
            </dl>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Wallets</CardTitle>
        </CardHeader>
        <CardContent>
          {user.wallets.length === 0 ? (
            <EmptyState title="No wallets yet" />
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              {user.wallets.map((w) => (
                <div key={w.id} className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">{w.currency}</p>
                  <p className="text-lg font-semibold">
                    <CurrencyAmount amount={w.balance.toString()} currency={w.currency} />
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="investments">
        <TabsList>
          <TabsTrigger value="investments">Investments ({investments.length})</TabsTrigger>
          <TabsTrigger value="deposits">Deposits ({deposits.length})</TabsTrigger>
          <TabsTrigger value="withdrawals">Withdrawals ({withdrawals.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="investments" className="mt-4">
          {investments.length === 0 ? (
            <EmptyState title="No investments" />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Package</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Earned</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Started</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {investments.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-medium">{inv.package.name}</TableCell>
                      <TableCell>
                        <CurrencyAmount amount={inv.amount.toString()} currency={inv.currency} />
                      </TableCell>
                      <TableCell>
                        <CurrencyAmount amount={inv.totalEarned.toString()} currency={inv.currency} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={inv.status} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {inv.startDate.toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="deposits" className="mt-4">
          {deposits.length === 0 ? (
            <EmptyState title="No deposits" />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Amount</TableHead>
                    <TableHead>Network</TableHead>
                    <TableHead>Tx hash</TableHead>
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
        </TabsContent>

        <TabsContent value="withdrawals" className="mt-4">
          {withdrawals.length === 0 ? (
            <EmptyState title="No withdrawals" />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Amount</TableHead>
                    <TableHead>Net</TableHead>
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
                        <CurrencyAmount amount={w.netAmount.toString()} currency={w.currency} />
                      </TableCell>
                      <TableCell className="max-w-40 truncate font-mono text-xs text-muted-foreground">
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
        </TabsContent>
      </Tabs>
    </div>
  );
}
