"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { getDepositAddressAction, createDepositAction } from "@/lib/actions/deposits";
import { CopyButton } from "@/components/copy-button";
import { QrCode } from "@/components/qr-code";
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
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type CurrencyWithNetworks = {
  symbol: string;
  name: string;
  networks: { name: string }[];
};

export function DepositFlow({ currencies }: { currencies: CurrencyWithNetworks[] }) {
  const router = useRouter();
  const [currency, setCurrency] = useState(currencies[0]?.symbol ?? "");
  const availableNetworks = currencies.find((c) => c.symbol === currency)?.networks ?? [];
  const [network, setNetwork] = useState(availableNetworks[0]?.name ?? "");

  const [address, setAddress] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [addressLoading, startAddressFetch] = useTransition();

  const [amount, setAmount] = useState("");
  const [txHash, setTxHash] = useState("");
  const [proofReference, setProofReference] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function onCurrencyChange(value: string) {
    setCurrency(value);
    // Re-sync the network choice for the newly-selected currency, right in
    // the event handler rather than a reactive effect (nothing async here).
    const networks = currencies.find((c) => c.symbol === value)?.networks ?? [];
    setNetwork(networks[0]?.name ?? "");
  }

  // Fetch (or generate) the standing address whenever currency/network settle.
  useEffect(() => {
    if (!currency || !network) return;
    let cancelled = false;
    startAddressFetch(async () => {
      const result = await getDepositAddressAction({ currency, network });
      if (cancelled) return;
      if ("error" in result) {
        setAddressError(result.error);
        setAddress(null);
      } else {
        setAddressError(null);
        setAddress(result.data.address);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [currency, network]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);

    const result = await createDepositAction({ currency, network, amount, txHash, proofReference });

    setSubmitting(false);

    if ("error" in result) {
      setSubmitError(result.error);
      return;
    }

    setSubmitted(true);
    setAmount("");
    setTxHash("");
    setProofReference("");
    router.refresh();
  }

  if (currencies.length === 0) {
    return (
      <Alert>
        <AlertDescription>
          No currencies with an active network are configured yet. An
          administrator needs to activate at least one currency and network
          before deposits can be requested.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Cryptocurrency</Label>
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

      {addressError && (
        <Alert variant="destructive">
          <AlertDescription>{addressError}</AlertDescription>
        </Alert>
      )}

      {network && !addressError && (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-6 sm:flex-row sm:items-start">
            {addressLoading || !address ? (
              <div className="flex size-[176px] items-center justify-center rounded-md border border-dashed text-xs text-muted-foreground">
                Generating address…
              </div>
            ) : (
              <QrCode value={address} />
            )}
            <div className="min-w-0 flex-1 space-y-2 text-center sm:text-left">
              <p className="text-sm font-medium">
                Your {currency} ({network}) deposit address
              </p>
              <div className="flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded border bg-muted px-2 py-1.5 font-mono text-xs">
                  {address ?? "…"}
                </code>
                {address && <CopyButton value={address} />}
              </div>
              <p className="text-xs text-muted-foreground">
                Demo address only — sending real funds here will not credit
                your account. Nothing sent to this address is monitored or
                verified automatically in this MVP.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <Separator />

      <div>
        <p className="text-sm font-medium">How this works (demo)</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Pick a currency and network above to see your demo deposit address.</li>
          <li>
            In a real deployment you&apos;d send funds to that address. In this
            demo, skip that — no real transfer is needed or checked.
          </li>
          <li>
            Submit the form below with the amount you&apos;re simulating (and a
            transaction hash if you have one to reference).
          </li>
          <li>An admin reviews the claim and manually marks it complete, crediting your demo wallet.</li>
        </ol>
      </div>

      {submitted && (
        <Alert>
          <AlertDescription>
            Deposit claim submitted with status PENDING. It will show below
            once an admin reviews it — nothing has been verified on-chain.
          </AlertDescription>
        </Alert>
      )}
      {submitError && (
        <Alert variant="destructive">
          <AlertDescription>{submitError}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <Input
              id="amount"
              type="number"
              step="any"
              min="0"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="txHash">Transaction ID / hash (optional)</Label>
            <Input
              id="txHash"
              placeholder="If you have one to reference"
              value={txHash}
              onChange={(e) => setTxHash(e.target.value)}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="proofReference">Note for the reviewer (optional)</Label>
          <Input
            id="proofReference"
            value={proofReference}
            onChange={(e) => setProofReference(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={submitting || !network}>
          {submitting ? "Submitting..." : "Submit deposit claim"}
        </Button>
      </form>
    </div>
  );
}
