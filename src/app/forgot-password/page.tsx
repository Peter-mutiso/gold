"use client";

import { useState } from "react";
import Link from "next/link";
import { requestPasswordResetAction } from "@/lib/actions/auth";
import { AuthShell } from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const result = await requestPasswordResetAction({ email });

    setLoading(false);

    if ("error" in result) {
      setError(result.error);
      return;
    }

    setSubmitted(true);
  }

  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Reset your password"
      description="We'll send instructions to your email if an account exists."
    >
      <div className="space-y-6">
        {submitted ? (
          <Alert>
            <AlertDescription>
              If an account exists for that email, reset instructions have
              been sent. In this demo environment, no real email is sent —
              ask whoever is running the server to check its console log for
              the link.
            </AlertDescription>
          </Alert>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Sending..." : "Send reset link"}
            </Button>
          </form>
        )}
        <p className="text-center text-sm text-muted-foreground">
          Remembered it after all?{" "}
          <Link href="/login" className="text-primary underline underline-offset-4">
            Back to log in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
