"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { createWithdrawalAction } from "@/lib/actions/withdrawals";
import { CurrencyAmount } from "@/components/currency-amount";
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
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type NetworkOption = {
  name: string;
  minWithdrawal: string | null;
  maxWithdrawal: string | null;
  withdrawalFee: string;
};

type CurrencyWithNetworks = {
  symbol: string;
  name: string;
  networks: NetworkOption[];
};

type Step = "form" | "review" | "done";

export function WithdrawFlow({
  currencies,
  balances,
}: {
  currencies: CurrencyWithNetworks[];
  balances: Record<string, string>;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("form");

  const [currency, setCurrency] = useState(currencies[0]?.symbol ?? "");
  const availableNetworks = currencies.find((c) => c.symbol === currency)?.networks ?? [];
  const [network, setNetwork] = useState(availableNetworks[0]?.name ?? "");
  const selectedNetwork = availableNetworks.find((n) => n.name === network) ?? null;

  const [destinationAddress, setDestinationAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const balance = Number(balances[currency] ?? "0");
  const fee = Number(selectedNetwork?.withdrawalFee ?? "0");
  const min = selectedNetwork?.minWithdrawal ? Number(selectedNetwork.minWithdrawal) : 0;
  const max = selectedNetwork?.maxWithdrawal ? Number(selectedNetwork.maxWithdrawal) : Infinity;
  const netAmount = amount ? Number(amount) - fee : 0;

  function onCurrencyChange(value: string) {
    setCurrency(value);
    const networks = currencies.find((c) => c.symbol === value)?.networks ?? [];
    setNetwork(networks[0]?.name ?? "");
  }

  function goToReview(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const value = Number(amount);
    if (!destinationAddress.trim()) {
      setFormError("Enter a destination address.");
      return;
    }
    if (!amount || Number.isNaN(value) || value <= 0) {
      setFormError("Enter a valid amount.");
      return;
    }
    if (value < min || value > max) {
      const maxLabel = Number.isFinite(max) ? max : "no limit";
      setFormError(`Amount must be between ${min} and ${maxLabel} ${currency}.`);
      return;
    }
    if (value - fee <= 0) {
      setFormError(`Amount must be greater than the network fee of ${fee} ${currency}.`);
      return;
    }
    if (value > balance) {
      setFormError(`That's more than your available balance of ${balance} ${currency}.`);
      return;
    }

    setStep("review");
  }

  async function confirmWithdrawal() {
    setSubmitError(null);
    setSubmitting(true);

    // Server re-validates everything (active network, min/max, balance,
    // duplicate requests) — this client-side pass is only a UX shortcut.
    // `amount` is passed through as the raw string the user typed; the
    // server parses it into an exact Prisma.Decimal itself.
    const result = await createWithdrawalAction({
      currency,
      network,
      destinationAddress,
      amount,
    });

    setSubmitting(false);

    if ("error" in result) {
      setSubmitError(result.error);
      return;
    }

    setStep("done");
    router.refresh();
  }

  if (currencies.length === 0) {
    return (
      <Alert>
        <AlertDescription>
          No currencies with an active network are configured yet. An
          administrator needs to activate at least one currency and network
          before withdrawals can be requested.
        </AlertDescription>
      </Alert>
    );
  }

  if (step === "done") {
    return (
      <Card>
        <CardHeader className="items-center text-center">
          <CheckCircle2 className="mb-2 size-10 text-primary" aria-hidden="true" />
          <CardTitle>Withdrawal request submitted</CardTitle>
        </CardHeader>
        <CardContent className="text-center text-sm text-muted-foreground">
          Your request for {amount} {currency} is now PENDING admin review. No real payout has
          been sent — this is a demo.
        </CardContent>
        <CardFooter className="flex justify-center gap-3">
          <Button asChild variant="outline">
            <Link href="/dashboard/wallet">Back to wallet</Link>
          </Button>
          <Button onClick={() => setStep("form")}>Submit another</Button>
        </CardFooter>
      </Card>
    );
  }

  if (step === "review") {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Review your withdrawal</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {submitError && (
            <Alert variant="destructive">
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          )}
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Currency / network</dt>
              <dd className="font-medium">
                {currency} · {network}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="shrink-0 text-muted-foreground">Destination</dt>
              <dd className="truncate font-mono text-xs">{destinationAddress}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Amount requested</dt>
              <dd className="font-medium">
                <CurrencyAmount amount={amount} currency={currency} />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Network fee</dt>
              <dd className="font-medium">
                <CurrencyAmount amount={fee} currency={currency} />
              </dd>
            </div>
            <div className="flex justify-between border-t pt-2">
              <dt className="text-muted-foreground">You would receive (net)</dt>
              <dd className="font-medium">
                <CurrencyAmount amount={netAmount} currency={currency} />
              </dd>
            </div>
          </dl>
          <Separator />
          <p className="text-xs text-muted-foreground">
            This is a demo transaction — no real cryptocurrency is sent.
            Confirming will hold {amount} {currency} from your demo wallet
            until an admin reviews the request.
          </p>
        </CardContent>
        <CardFooter className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => setStep("form")} disabled={submitting}>
            Back
          </Button>
          <Button onClick={confirmWithdrawal} disabled={submitting}>
            {submitting ? "Submitting..." : "Confirm withdrawal"}
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <form onSubmit={goToReview} className="space-y-4">
      {formError && (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Currency</Label>
          <Select value={currency} onValueChange={onCurrencyChange}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {currencies.map((c) => (
                <SelectItem key={c.symbol} value={c.symbol}>
                  {c.symbol} — {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Network</Label>
          <Select value={network} onValueChange={setNetwork} disabled={availableNetworks.length === 0}>
            <SelectTrigger>
              <SelectValue placeholder={availableNetworks.length === 0 ? "No networks active" : undefined} />
            </SelectTrigger>
            <SelectContent>
              {availableNetworks.map((n) => (
                <SelectItem key={n.name} value={n.name}>
                  {n.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="destinationAddress">Destination address</Label>
        <Input
          id="destinationAddress"
          placeholder="Placeholder field — not validated against any real chain"
          required
          value={destinationAddress}
          onChange={(e) => setDestinationAddress(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="amount">Amount ({currency})</Label>
        <Input
          id="amount"
          type="number"
          step="any"
          min="0"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Available balance: {balance} {currency}
          {selectedNetwork &&
            ` · Range: ${min}–${Number.isFinite(max) ? max : "no limit"} ${currency} · Fee: ${fee} ${currency}`}
        </p>
      </div>

      <Button type="submit" disabled={!network}>
        Continue to review
      </Button>
    </form>
  );
}
