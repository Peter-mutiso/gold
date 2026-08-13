"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { createInvestmentAction } from "@/lib/actions/investments";
import { CurrencyAmount } from "@/components/currency-amount";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type Step = "amount" | "review" | "done";

export function PurchaseFlow({
  packageId,
  packageName,
  currency,
  minAmount,
  maxAmount,
  availableBalance,
}: {
  packageId: string;
  packageName: string;
  currency: string;
  minAmount: string;
  maxAmount: string;
  availableBalance: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("amount");
  const [amount, setAmount] = useState("");
  const [amountError, setAmountError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const min = Number(minAmount);
  const max = Number(maxAmount);
  const balance = Number(availableBalance);

  function validateAmount(): boolean {
    const value = Number(amount);
    if (!amount || Number.isNaN(value) || value <= 0) {
      setAmountError("Enter a valid amount.");
      return false;
    }
    if (value < min || value > max) {
      setAmountError(`Amount must be between ${minAmount} and ${maxAmount} ${currency}.`);
      return false;
    }
    if (value > balance) {
      setAmountError(
        `That's more than your available balance of ${availableBalance} ${currency}. Deposit demo funds first.`,
      );
      return false;
    }
    setAmountError(null);
    return true;
  }

  function goToReview(e: React.FormEvent) {
    e.preventDefault();
    if (validateAmount()) setStep("review");
  }

  async function confirmInvestment() {
    setSubmitError(null);
    setLoading(true);

    // Server re-validates everything (active status, min/max, balance) —
    // this client-side pass is only a UX shortcut, never authoritative.
    // `amount` is passed through as the raw string the user typed; the
    // server parses it into an exact Prisma.Decimal itself.
    const result = await createInvestmentAction({ packageId, amount });

    setLoading(false);

    if ("error" in result) {
      setSubmitError(result.error);
      return;
    }

    setStep("done");
    router.refresh();
  }

  if (step === "done") {
    return (
      <Card>
        <CardHeader className="items-center text-center">
          <CheckCircle2 className="mb-2 size-10 text-primary" aria-hidden="true" />
          <CardTitle>Investment created</CardTitle>
        </CardHeader>
        <CardContent className="text-center text-sm text-muted-foreground">
          Your demo investment of {amount} {currency} in {packageName} is now active.
        </CardContent>
        <CardFooter className="flex justify-center gap-3">
          <Button asChild variant="outline">
            <Link href="/dashboard/mining-packages">Browse more packages</Link>
          </Button>
          <Button asChild>
            <Link href="/dashboard/my-mining">View my mining</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (step === "review") {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Review your investment</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {submitError && (
            <Alert variant="destructive">
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          )}
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Package</dt>
              <dd className="font-medium">{packageName}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Amount</dt>
              <dd className="font-medium">
                <CurrencyAmount amount={amount} currency={currency} />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Source</dt>
              <dd className="font-medium">Demo wallet balance</dd>
            </div>
          </dl>
          <Separator />
          <p className="text-xs text-muted-foreground">
            This is a demo transaction — no real cryptocurrency moves. Confirming will debit your
            demo wallet and create an investment record.
          </p>
        </CardContent>
        <CardFooter className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => setStep("amount")} disabled={loading}>
            Back
          </Button>
          <Button onClick={confirmInvestment} disabled={loading}>
            {loading ? "Confirming..." : "Confirm investment"}
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Invest in {packageName}</CardTitle>
      </CardHeader>
      <form onSubmit={goToReview}>
        <CardContent className="space-y-4">
          {amountError && (
            <Alert variant="destructive">
              <AlertDescription>{amountError}</AlertDescription>
            </Alert>
          )}
          <div className="space-y-2">
            <Label htmlFor="amount">Amount ({currency})</Label>
            <Input
              id="amount"
              type="number"
              step="any"
              min={minAmount}
              max={maxAmount}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Range: {minAmount}–{maxAmount} {currency} · Available balance: {availableBalance}{" "}
              {currency}
            </p>
          </div>
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit">Continue to review</Button>
        </CardFooter>
      </form>
    </Card>
  );
}
