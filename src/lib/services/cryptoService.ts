import "server-only";
import crypto from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Abstraction over whatever real blockchain/payment provider eventually
 * backs deposits and withdrawals (a node RPC, a custodial API, a service
 * like Coinbase Commerce or BitGo, etc). depositService and
 * withdrawalService are written against this interface only — swapping the
 * `cryptoProvider` implementation below is the entire integration surface;
 * no UI or business-logic code should need to change.
 *
 * The current implementation is a deterministic mock: no real chain is
 * contacted, no real funds move, and — deliberately — nothing here ever
 * reports a transaction as found, confirmed, or verified. A real provider
 * is what earns those claims; faking them here would be actively
 * misleading in what is still an MVP.
 */
export interface CryptoProvider {
  /** Returns a deposit address for the user to (nominally) send funds to on the given network. */
  generateDepositAddress(params: {
    userId: string;
    currency: string;
    network: string;
  }): Promise<{ address: string }>;

  /** Would look up a transaction by hash on the given network. Always null here — no chain is queried. */
  getTransaction(params: {
    txHash: string;
    network: string;
  }): Promise<CryptoTransaction | null>;

  /** Would verify a transaction pays the expected amount to the expected address. Always unverified here. */
  verifyTransaction(params: {
    txHash: string;
    network: string;
    expectedAddress: string;
    expectedAmount: Prisma.Decimal;
  }): Promise<{ verified: boolean; confirmations: number; reason: string }>;

  /** Would return the current confirmation count for a transaction. Always 0 here. */
  getConfirmations(params: { txHash: string; network: string }): Promise<number>;

  /** Would broadcast an outgoing payout. `amount` is a Prisma.Decimal — a real implementation constructing an on-chain transaction needs exact precision, not a JS float. Returns a mock reference only. */
  sendWithdrawal(params: {
    destinationAddress: string;
    amount: Prisma.Decimal;
    currency: string;
    network: string;
  }): Promise<{ reference: string; status: "SUBMITTED" | "FAILED" }>;
}

export type CryptoTransaction = {
  txHash: string;
  network: string;
  amount: string | null;
  confirmations: number;
  status: "not_found" | "pending" | "confirmed";
};

const NOT_WIRED_UP =
  "No real blockchain provider is configured yet — this MVP never confirms deposits automatically. An admin reviews and completes them manually.";

class MockCryptoProvider implements CryptoProvider {
  async generateDepositAddress({
    userId,
    currency,
    network,
  }: {
    userId: string;
    currency: string;
    network: string;
  }) {
    // Deterministic-but-fake address so repeated demo requests are stable
    // per user/currency/network without needing any real wallet infra.
    const hash = crypto
      .createHash("sha256")
      .update(`${userId}:${currency}:${network}:${process.env.AUTH_SECRET ?? "demo"}`)
      .digest("hex");
    return { address: `DEMO-${currency}-${network}-${hash.slice(0, 20)}`.toUpperCase() };
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- params kept for interface parity with a future real implementation
  async getTransaction(params: { txHash: string; network: string }): Promise<CryptoTransaction | null> {
    return null;
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- params kept for interface parity with a future real implementation
  async verifyTransaction(params: {
    txHash: string;
    network: string;
    expectedAddress: string;
    expectedAmount: Prisma.Decimal;
  }) {
    return { verified: false, confirmations: 0, reason: NOT_WIRED_UP };
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- params kept for interface parity with a future real implementation
  async getConfirmations(params: { txHash: string; network: string }): Promise<number> {
    return 0;
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- params kept for interface parity with a future real implementation
  async sendWithdrawal(params: {
    destinationAddress: string;
    amount: Prisma.Decimal;
    currency: string;
    network: string;
  }) {
    return {
      reference: `DEMO-PAYOUT-${crypto.randomUUID()}`,
      status: "SUBMITTED" as const,
    };
  }
}

export const cryptoProvider: CryptoProvider = new MockCryptoProvider();
