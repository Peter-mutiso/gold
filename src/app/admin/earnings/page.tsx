import Link from "next/link";
import { listAllEarnings } from "@/lib/services/earningService";
import { DemoBadge } from "@/components/demo-badge";
import { CurrencyAmount } from "@/components/currency-amount";
import { EmptyState } from "@/components/empty-state";
import { AdminFilterBar } from "@/components/admin/filter-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

export default async function AdminEarningsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; method?: string }>;
}) {
  const params = await searchParams;
  const earnings = await listAllEarnings({ search: params.q, method: params.method || undefined });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Earnings</h1>
        <DemoBadge label="NO REAL RETURNS" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Configure demo earning settings</CardTitle>
          <CardDescription>
            Each package&apos;s calculation method, schedule, and rate/amount
            live on the package itself — there is no separate global
            formula. Manual per-investment runs and audit trail for every
            credit live on Investments.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/packages">Configure package earning methods</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/investments">Run or credit earnings</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/audit-log?q=earning">Audit earning-related actions</Link>
          </Button>
        </CardContent>
      </Card>

      <AdminFilterBar
        action="/admin/earnings"
        searchPlaceholder="Search user, email, or package…"
        searchDefault={params.q}
        filters={[
          {
            name: "method",
            label: "Method",
            value: params.method,
            options: [
              { label: "Manual", value: "MANUAL" },
              { label: "Fixed", value: "FIXED" },
              { label: "Percentage", value: "PERCENTAGE" },
              { label: "Duration based", value: "DURATION_BASED" },
              { label: "Production based", value: "PRODUCTION_BASED" },
            ],
          },
        ]}
      />

      {earnings.length === 0 ? (
        <EmptyState title="No earnings match these filters" />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Package</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Note</TableHead>
                <TableHead>When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {earnings.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>
                    <Link href={`/admin/users/${e.user.id}`} className="font-medium underline-offset-4 hover:underline">
                      {e.user.name ?? "—"}
                    </Link>
                    <div className="text-xs text-muted-foreground">{e.user.email}</div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{e.investment.package.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">
                      {e.method.replaceAll("_", " ")}
                    </Badge>
                    {e.isDemo && (
                      <Badge variant="outline" className="ml-1 border-amber-500/40 text-xs text-amber-700 dark:text-amber-400">
                        DEMO
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <CurrencyAmount amount={e.amount.toString()} currency={e.currency} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {e.periodStart ? e.periodStart.toLocaleDateString() : "—"}
                  </TableCell>
                  <TableCell className="max-w-64 truncate text-muted-foreground" title={e.note ?? undefined}>
                    {e.note ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{e.createdAt.toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
