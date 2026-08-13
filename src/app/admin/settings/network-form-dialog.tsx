"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createNetworkAction, updateNetworkAction } from "@/lib/actions/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type NetworkFormValues = {
  id?: string;
  currencySymbol: string;
  name: string;
  minConfirmations: string;
  minWithdrawal: string;
  maxWithdrawal: string;
  withdrawalFee: string;
};

export function NetworkFormDialog({
  currencySymbols,
  initial,
  trigger,
}: {
  currencySymbols: string[];
  initial?: NetworkFormValues;
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<NetworkFormValues>(
    initial ?? {
      currencySymbol: currencySymbols[0] ?? "",
      name: "",
      minConfirmations: "1",
      minWithdrawal: "",
      maxWithdrawal: "",
      withdrawalFee: "0",
    },
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function set<K extends keyof NetworkFormValues>(key: K, value: NetworkFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const input = {
      currencySymbol: values.currencySymbol,
      name: values.name,
      minConfirmations: Number(values.minConfirmations),
      // Raw strings through to the server, which parses them into exact
      // Prisma.Decimal values itself (see optionalAmountSchema /
      // nonNegativeAmountSchema in validations/shared.ts).
      minWithdrawal: values.minWithdrawal,
      maxWithdrawal: values.maxWithdrawal,
      withdrawalFee: values.withdrawalFee,
    };

    const result = values.id
      ? await updateNetworkAction(values.id, input)
      : await createNetworkAction(input);

    setLoading(false);

    if ("error" in result) {
      setError(result.error);
      return;
    }

    setOpen(false);
    router.refresh();
  }

  if (currencySymbols.length === 0 && !values.id) {
    return (
      <Button size="sm" disabled title="Add a currency first">
        Add network
      </Button>
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setError(null);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{values.id ? "Edit network" : "Add network"}</DialogTitle>
          <DialogDescription>
            A currency can settle on more than one chain (e.g. USDT on TRC20
            vs ERC20). Withdrawal limits and the fee are placeholders until
            the client approves real terms.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Currency</Label>
              <Select
                value={values.currencySymbol}
                onValueChange={(v) => set("currencySymbol", v)}
                disabled={!!values.id}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(values.id ? [values.currencySymbol] : currencySymbols).map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">Network name</Label>
              <Input
                id="name"
                required
                disabled={!!values.id}
                placeholder="e.g. TRC20"
                value={values.name}
                onChange={(e) => set("name", e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="minWithdrawal">Min withdrawal</Label>
              <Input
                id="minWithdrawal"
                type="number"
                step="any"
                min="0"
                placeholder="No minimum"
                value={values.minWithdrawal}
                onChange={(e) => set("minWithdrawal", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxWithdrawal">Max withdrawal</Label>
              <Input
                id="maxWithdrawal"
                type="number"
                step="any"
                min="0"
                placeholder="No limit"
                value={values.maxWithdrawal}
                onChange={(e) => set("maxWithdrawal", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="withdrawalFee">Withdrawal fee</Label>
              <Input
                id="withdrawalFee"
                type="number"
                step="any"
                min="0"
                value={values.withdrawalFee}
                onChange={(e) => set("withdrawalFee", e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="minConfirmations">Minimum confirmations (placeholder)</Label>
            <Input
              id="minConfirmations"
              type="number"
              min="0"
              value={values.minConfirmations}
              onChange={(e) => set("minConfirmations", e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Not enforced yet — no real chain is queried in this MVP.
            </p>
          </div>

          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : values.id ? "Save changes" : "Add network"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
