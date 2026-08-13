import "server-only";
import { prisma } from "@/lib/prisma";
import { requireUser, requireAdmin, assertOwnerOrAdmin } from "@/lib/authz";
import { Prisma } from "@/generated/prisma/client";

export async function listMyWallets() {
  const user = await requireUser();
  return prisma.wallet.findMany({ where: { userId: user.id }, orderBy: { currency: "asc" } });
}

export async function listWalletsForUser(userId: string) {
  const user = await requireUser();
  assertOwnerOrAdmin(user, userId);
  return prisma.wallet.findMany({ where: { userId }, orderBy: { currency: "asc" } });
}

export async function listAllWallets(params: { search?: string; currency?: string; take?: number } = {}) {
  await requireAdmin();

  const where: Prisma.WalletWhereInput = {
    currency: params.currency,
    ...(params.search
      ? {
          user: {
            OR: [
              { name: { contains: params.search, mode: "insensitive" } },
              { email: { contains: params.search, mode: "insensitive" } },
            ],
          },
        }
      : {}),
  };

  return prisma.wallet.findMany({
    where,
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: [{ currency: "asc" }, { balance: "desc" }],
    take: params.take ?? 200,
  });
}

/** Gets or creates a zero-balance wallet row for a user/currency pair. Internal use by other services. */
export async function getOrCreateWallet(
  userId: string,
  currency: string,
  client?: Prisma.TransactionClient,
) {
  const db = client ?? prisma;
  return db.wallet.upsert({
    where: { userId_currency: { userId, currency } },
    update: {},
    create: { userId, currency, balance: 0 },
  });
}

/**
 * Credits a wallet balance. Internal use by other services — always call
 * within a transaction alongside the corresponding ledger entry.
 *
 * `amount` is a Prisma.Decimal, never a JS `number` — see money.ts for why.
 * A plain addition of two already-DB-precision Decimals never needs
 * rounding, so this never quantizes; callers that computed `amount` via
 * multiplication or division (the earnings engine) are responsible for
 * quantizing *before* calling this, per the same policy.
 */
export async function creditWallet(
  userId: string,
  currency: string,
  amount: Prisma.Decimal,
  client: Prisma.TransactionClient,
) {
  await getOrCreateWallet(userId, currency, client);
  return client.wallet.update({
    where: { userId_currency: { userId, currency } },
    data: { balance: { increment: amount } },
  });
}

/**
 * Debits a wallet balance. Internal use by other services. Throws a plain
 * Error if funds are insufficient — callers should validate balance with
 * `hasSufficientBalance` first for a friendlier user-facing message, this
 * is the last-line guard.
 *
 * The check-and-decrement is a single conditional `UPDATE ... WHERE balance
 * >= amount`, not a separate read-then-write — that's what makes it safe
 * against two concurrent debits racing each other to overdraw the same
 * wallet (double-spend). Postgres row-locks the update, so a second
 * concurrent call re-evaluates the WHERE clause against the first call's
 * already-committed balance rather than a stale read. The comparison and
 * the decrement both happen in exact Decimal/NUMERIC arithmetic on the
 * database side — `amount` is passed through as a Decimal, never coerced
 * to a float first.
 */
export async function debitWallet(
  userId: string,
  currency: string,
  amount: Prisma.Decimal,
  client: Prisma.TransactionClient,
) {
  await getOrCreateWallet(userId, currency, client);

  const { count } = await client.wallet.updateMany({
    where: { userId, currency, balance: { gte: amount } },
    data: { balance: { decrement: amount } },
  });

  if (count === 0) {
    throw new Error("Insufficient wallet balance.");
  }

  return client.wallet.findUniqueOrThrow({ where: { userId_currency: { userId, currency } } });
}

export async function hasSufficientBalance(userId: string, currency: string, amount: Prisma.Decimal) {
  const wallet = await prisma.wallet.findUnique({ where: { userId_currency: { userId, currency } } });
  if (!wallet) return false;
  return wallet.balance.greaterThanOrEqualTo(amount);
}
