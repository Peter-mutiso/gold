import { listCurrencies, listNetworks, getSetting } from "@/lib/services/settingsService";
import { DemoBadge } from "@/components/demo-badge";
import { EmptyState } from "@/components/empty-state";
import { CurrencyAmount } from "@/components/currency-amount";
import { AddCurrencyDialog } from "./add-currency-dialog";
import { NetworkFormDialog } from "./network-form-dialog";
import { CurrencyActiveToggle } from "./currency-active-toggle";
import { NetworkActiveToggle } from "./network-active-toggle";
import { DemoModeToggle } from "./demo-mode-toggle";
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

export default async function AdminSettingsPage() {
  const currencies = await listCurrencies();
  const networks = await listNetworks();
  const demoModeSetting = await getSetting("demoMode");
  const demoModeEnabled = demoModeSetting ? demoModeSetting.value === true : true;
  const currencySymbols = currencies.map((c) => c.symbol);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Platform settings</h1>
        <DemoBadge />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Platform mode</CardTitle>
          <CardDescription>
            Keep this on until the client approves real financial rules and
            real payment integrations are wired up.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DemoModeToggle enabled={demoModeEnabled} />
        </CardContent>
      </Card>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold tracking-tight">Supported currencies</h2>
          <AddCurrencyDialog />
        </div>

        {currencies.length === 0 ? (
          <EmptyState title="No currencies configured yet" />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Symbol</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Active</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currencies.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.symbol}</TableCell>
                    <TableCell className="text-muted-foreground">{c.name}</TableCell>
                    <TableCell>
                      <CurrencyActiveToggle id={c.id} isActive={c.isActive} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold tracking-tight">Networks</h2>
          <NetworkFormDialog
            currencySymbols={currencySymbols}
            trigger={<Button size="sm">Add network</Button>}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          A currency can settle on more than one chain — activate only the
          networks your deposit and withdrawal flows should offer. Min/max
          withdrawal and fee are demo placeholders until the client approves
          real terms.
        </p>

        {networks.length === 0 ? (
          <EmptyState title="No networks configured yet" />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Currency</TableHead>
                  <TableHead>Network</TableHead>
                  <TableHead>Min withdrawal</TableHead>
                  <TableHead>Max withdrawal</TableHead>
                  <TableHead>Fee</TableHead>
                  <TableHead>Min. confirmations</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {networks.map((n) => (
                  <TableRow key={n.id}>
                    <TableCell className="font-medium">{n.currencySymbol}</TableCell>
                    <TableCell className="text-muted-foreground">{n.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {n.minWithdrawal ? (
                        <CurrencyAmount amount={n.minWithdrawal.toString()} currency={n.currencySymbol} />
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {n.maxWithdrawal ? (
                        <CurrencyAmount amount={n.maxWithdrawal.toString()} currency={n.currencySymbol} />
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      <CurrencyAmount amount={n.withdrawalFee.toString()} currency={n.currencySymbol} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">{n.minConfirmations}</TableCell>
                    <TableCell>
                      <NetworkActiveToggle id={n.id} isActive={n.isActive} />
                    </TableCell>
                    <TableCell>
                      <NetworkFormDialog
                        currencySymbols={currencySymbols}
                        initial={{
                          id: n.id,
                          currencySymbol: n.currencySymbol,
                          name: n.name,
                          minConfirmations: n.minConfirmations.toString(),
                          minWithdrawal: n.minWithdrawal?.toString() ?? "",
                          maxWithdrawal: n.maxWithdrawal?.toString() ?? "",
                          withdrawalFee: n.withdrawalFee.toString(),
                        }}
                        trigger={
                          <Button size="sm" variant="outline">
                            Edit
                          </Button>
                        }
                      />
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
