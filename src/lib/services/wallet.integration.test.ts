import "dotenv/config";
import { test, describe, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { toMoney } from "@/lib/money";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Integration tests against the real dev database (same DATABASE_URL the
 * app itself uses) — the pure-logic tests in earningsProvider.test.ts and
 * money.test.ts cover calculation correctness in isolation; these cover
 * what actually happens to a stored balance, including under concurrency,
 * after the Decimal refactor.
 *
 * These call the exact same Prisma operations walletService.ts's
 * creditWallet/debitWallet run (a plain `increment`/`decrement`, and the
 * conditional `updateMany(... balance: { gte: amount } ...)` that makes a
 * debit atomic) rather than importing that module directly: walletService
 * re-exports from authz.ts → auth.ts → next-auth, and next-auth v5's
 * package pulls in `next/navigation`, which only resolves correctly under
 * Next's own bundler — not plain Node, even with `--conditions=react-server`
 * (that flag only solves the `server-only` marker package, a much narrower
 * problem). That import coupling is pre-existing and orthogonal to this
 * refactor, so rather than restructure walletService.ts to test around it,
 * these tests exercise the identical database operation directly. What's
 * actually being verified — exact Decimal arithmetic through a real
 * Postgres round-trip, and atomicity under concurrent writes — is the same
 * either way.
 */

const TEST_CURRENCY = "USDT";

async function createTestUser() {
  const email = `decimal-test-${crypto.randomUUID()}@example.test`;
  return prisma.user.create({ data: { email, name: "Decimal Refactor Test User" } });
}

async function deleteTestUser(userId: string) {
  await prisma.user.delete({ where: { id: userId } }).catch(() => {});
}

async function credit(userId: string, currency: string, amount: Prisma.Decimal) {
  await prisma.wallet.upsert({
    where: { userId_currency: { userId, currency } },
    update: {},
    create: { userId, currency, balance: 0 },
  });
  return prisma.wallet.update({
    where: { userId_currency: { userId, currency } },
    data: { balance: { increment: amount } },
  });
}

/** Mirrors walletService.debitWallet's atomic conditional update exactly — see the file-level comment for why this isn't imported. */
async function debit(userId: string, currency: string, amount: Prisma.Decimal) {
  await prisma.wallet.upsert({
    where: { userId_currency: { userId, currency } },
    update: {},
    create: { userId, currency, balance: 0 },
  });
  const { count } = await prisma.wallet.updateMany({
    where: { userId, currency, balance: { gte: amount } },
    data: { balance: { decrement: amount } },
  });
  if (count === 0) throw new Error("Insufficient wallet balance.");
}

describe("wallet balance updates — after the Decimal refactor", () => {
  test("credit then debit of a value with 8 decimal places nets back to exactly zero", async () => {
    const user = await createTestUser();
    try {
      const amount = toMoney("1234.56789012");

      await credit(user.id, TEST_CURRENCY, amount);
      let wallet = await prisma.wallet.findUniqueOrThrow({
        where: { userId_currency: { userId: user.id, currency: TEST_CURRENCY } },
      });
      assert.ok(wallet.balance.equals("1234.56789012"));

      await debit(user.id, TEST_CURRENCY, amount);
      wallet = await prisma.wallet.findUniqueOrThrow({
        where: { userId_currency: { userId: user.id, currency: TEST_CURRENCY } },
      });
      assert.ok(wallet.balance.equals(0));
    } finally {
      await deleteTestUser(user.id);
    }
  });

  test("many small exact credits sum to the exact expected total (no float drift across repeated writes)", async () => {
    const user = await createTestUser();
    try {
      // 0.1 + 0.2 (times ten) is the textbook float-drift case — in IEEE-754
      // float, summing 0.1 thirty times does not land on exactly 3.0.
      for (let i = 0; i < 10; i++) await credit(user.id, TEST_CURRENCY, toMoney("0.1"));
      for (let i = 0; i < 10; i++) await credit(user.id, TEST_CURRENCY, toMoney("0.2"));

      const wallet = await prisma.wallet.findUniqueOrThrow({
        where: { userId_currency: { userId: user.id, currency: TEST_CURRENCY } },
      });
      assert.ok(wallet.balance.equals(3), `expected exactly 3, got ${wallet.balance.toString()}`);
    } finally {
      await deleteTestUser(user.id);
    }
  });

  test("a debit greater than the balance is rejected and leaves the balance unchanged", async () => {
    const user = await createTestUser();
    try {
      await credit(user.id, TEST_CURRENCY, toMoney("10"));

      await assert.rejects(debit(user.id, TEST_CURRENCY, toMoney("10.00000001")));

      const wallet = await prisma.wallet.findUniqueOrThrow({
        where: { userId_currency: { userId: user.id, currency: TEST_CURRENCY } },
      });
      assert.ok(wallet.balance.equals(10));
    } finally {
      await deleteTestUser(user.id);
    }
  });

  test("a debit of the exact balance succeeds down to precisely zero, not a rounding-induced dust amount", async () => {
    const user = await createTestUser();
    try {
      await credit(user.id, TEST_CURRENCY, toMoney("0.00000001"));
      await debit(user.id, TEST_CURRENCY, toMoney("0.00000001"));

      const wallet = await prisma.wallet.findUniqueOrThrow({
        where: { userId_currency: { userId: user.id, currency: TEST_CURRENCY } },
      });
      assert.ok(wallet.balance.equals(0));
    } finally {
      await deleteTestUser(user.id);
    }
  });

  test("concurrent debits against a balance that can only satisfy one of them: exactly one succeeds, balance never goes negative", async () => {
    const user = await createTestUser();
    try {
      await credit(user.id, TEST_CURRENCY, toMoney("100"));

      // Five concurrent attempts to withdraw the full balance — at most one
      // can win. This is exactly the double-spend shape a real concurrent
      // withdrawal request or a duplicated retry would produce.
      const attempts = await Promise.allSettled(
        Array.from({ length: 5 }, () => debit(user.id, TEST_CURRENCY, toMoney("100"))),
      );

      const succeeded = attempts.filter((a) => a.status === "fulfilled");
      assert.equal(succeeded.length, 1, "exactly one concurrent debit of the full balance should succeed");

      const wallet = await prisma.wallet.findUniqueOrThrow({
        where: { userId_currency: { userId: user.id, currency: TEST_CURRENCY } },
      });
      assert.ok(wallet.balance.equals(0));
      assert.ok(!wallet.balance.isNegative(), "balance must never go negative");
    } finally {
      await deleteTestUser(user.id);
    }
  });
});

after(async () => {
  await prisma.$disconnect();
});
