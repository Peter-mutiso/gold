import "server-only";
import { prisma } from "@/lib/prisma";
import { requireUser, requireAdmin } from "@/lib/authz";
import { NotFoundError, ConflictError } from "@/lib/errors";
import {
  createWithdrawalSchema,
  type CreateWithdrawalInput,
} from "@/lib/validations/withdrawal";
import { cryptoProvider } from "@/lib/services/cryptoService";
import { creditWallet, debitWallet } from "@/lib/services/walletService";
import { getActiveNetwork } from "@/lib/services/settingsService";
import { notify } from "@/lib/services/notificationService";
import { logAudit } from "@/lib/services/auditService";
import { ZERO_MONEY, isZeroOrNegative } from "@/lib/money";
import type { Prisma, WithdrawalStatus } from "@/generated/prisma/client";

// How long a matching in-flight request blocks an identical resubmission —
// long enough to absorb a double-click or a client-side retry, short enough
// that a user isn't stuck if they genuinely want to submit the same amount
// again a bit later.
const DUPLICATE_WINDOW_MS = 30_000;

export async function listMyWithdrawals() {
  const user = await requireUser();
  return prisma.withdrawal.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
}

export async function listAllWithdrawals(
  params: { status?: WithdrawalStatus; search?: string; userId?: string; take?: number } = {},
) {
  await requireAdmin();

  const where: Prisma.WithdrawalWhereInput = {
    status: params.status,
    userId: params.userId,
    ...(params.search
      ? {
          OR: [
            { user: { name: { contains: params.search, mode: "insensitive" } } },
            { user: { email: { contains: params.search, mode: "insensitive" } } },
            { destinationAddress: { contains: params.search, mode: "insensitive" } },
            { txHash: { contains: params.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  return prisma.withdrawal.findMany({
    where,
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: params.take ?? 100,
  });
}

/**
 * Creates a withdrawal request. The full requested amount is held (debited
 * from the demo wallet) immediately, atomically, so concurrent requests
 * can't jointly overdraw the same wallet (see walletService.debitWallet).
 * No real payout is ever sent — see cryptoService.sendWithdrawal.
 */
export async function createWithdrawalRequest(input: CreateWithdrawalInput) {
  const user = await requireUser();
  const data = createWithdrawalSchema.parse(input);

  const currency = await prisma.supportedCurrency.findUnique({ where: { symbol: data.currency } });
  if (!currency?.isActive) throw new NotFoundError("Currency not available.");

  const network = await getActiveNetwork(data.currency, data.network);
  if (!network) throw new NotFoundError("Network not available for this currency.");

  const min = network.minWithdrawal ?? ZERO_MONEY;
  const max = network.maxWithdrawal; // null = no upper bound
  if (data.amount.lessThan(min) || (max !== null && data.amount.greaterThan(max))) {
    const maxLabel = max !== null ? max.toString() : "no limit";
    throw new ConflictError(`Amount must be between ${min.toString()} and ${maxLabel} ${data.currency}.`);
  }

  // Exact subtraction of two values already at the DB's 8dp precision —
  // never needs rounding (see money.ts).
  const fee = network.withdrawalFee;
  const netAmount = data.amount.minus(fee);
  if (isZeroOrNegative(netAmount)) {
    throw new ConflictError(`Amount must be greater than the network fee of ${fee.toString()} ${data.currency}.`);
  }

  // Duplicate-submission guard: reject an identical request made moments
  // ago (double-click / client retry), independent of the wallet balance
  // check below.
  const recentDuplicate = await prisma.withdrawal.findFirst({
    where: {
      userId: user.id,
      currency: data.currency,
      network: data.network,
      destinationAddress: data.destinationAddress,
      amount: data.amount,
      status: "PENDING",
      createdAt: { gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) },
    },
  });
  if (recentDuplicate) {
    throw new ConflictError("A matching withdrawal request was just submitted. Please wait a moment before retrying.");
  }

  const withdrawal = await prisma.$transaction(async (tx) => {
    try {
      await debitWallet(user.id, data.currency, data.amount, tx);
    } catch {
      throw new ConflictError("Insufficient wallet balance.");
    }

    const created = await tx.withdrawal.create({
      data: {
        userId: user.id,
        amount: data.amount,
        fee,
        netAmount,
        currency: data.currency,
        network: data.network,
        destinationAddress: data.destinationAddress,
      },
    });

    await notify({
      userId: user.id,
      type: "WITHDRAWAL",
      title: "Withdrawal request submitted",
      message: `Your request to withdraw ${data.amount} ${data.currency} is pending review. This is a demo — no real payout is sent.`,
      client: tx,
    });

    return created;
  });

  return withdrawal;
}

/**
 * Atomically moves a withdrawal from one of `fromStatuses` to `toStatus` —
 * a conditional `UPDATE ... WHERE status IN (...)`, not a separate
 * read-then-write, so two admins clicking the same action at once (or a
 * double-submitted click) can't both succeed and double-process the same
 * request. Returns null if no row matched (already moved, or not found).
 */
async function transitionStatus(
  tx: Prisma.TransactionClient,
  withdrawalId: string,
  fromStatuses: WithdrawalStatus[],
  toStatus: WithdrawalStatus,
  data: Prisma.WithdrawalUncheckedUpdateManyInput = {},
) {
  const { count } = await tx.withdrawal.updateMany({
    where: { id: withdrawalId, status: { in: fromStatuses } },
    data: { ...data, status: toStatus },
  });
  return count > 0;
}

async function refundHold(withdrawal: { userId: string; currency: string; amount: Prisma.Decimal }, tx: Prisma.TransactionClient) {
  await creditWallet(withdrawal.userId, withdrawal.currency, withdrawal.amount, tx);
}

/** Admin: approves a pending request. No wallet effect — funds are already held. */
export async function approveWithdrawal(withdrawalId: string, adminNote?: string) {
  const admin = await requireAdmin();

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.withdrawal.findUnique({ where: { id: withdrawalId } });
    if (!existing) throw new NotFoundError("Withdrawal not found.");

    const moved = await transitionStatus(tx, withdrawalId, ["PENDING"], "APPROVED", {
      reviewedById: admin.id,
      reviewedAt: new Date(),
      adminNote: adminNote || null,
    });
    if (!moved) throw new ConflictError("Only a pending withdrawal can be approved.");

    return tx.withdrawal.findUniqueOrThrow({ where: { id: withdrawalId } });
  });

  await notify({
    userId: updated.userId,
    type: "WITHDRAWAL",
    title: "Withdrawal approved",
    message: `Your withdrawal of ${updated.amount.toString()} ${updated.currency} was approved and will be processed next.`,
  });

  await logAudit({ actorId: admin.id, action: "withdrawal.approve", targetType: "Withdrawal", targetId: withdrawalId });

  return updated;
}

/** Admin: starts (mock) processing an approved withdrawal. This is where a real provider send would be initiated. */
export async function markWithdrawalProcessing(withdrawalId: string, adminNote?: string) {
  const admin = await requireAdmin();

  const existing = await prisma.withdrawal.findUnique({ where: { id: withdrawalId } });
  if (!existing) throw new NotFoundError("Withdrawal not found.");
  if (existing.status !== "APPROVED") throw new ConflictError("Only an approved withdrawal can start processing.");

  const payout = await cryptoProvider.sendWithdrawal({
    destinationAddress: existing.destinationAddress ?? "",
    amount: existing.netAmount,
    currency: existing.currency,
    network: existing.network ?? "N/A",
  });

  const updated = await prisma.$transaction(async (tx) => {
    const moved = await transitionStatus(tx, withdrawalId, ["APPROVED"], "PROCESSING", {
      reviewedById: admin.id,
      reviewedAt: new Date(),
      adminNote: adminNote || null,
      txHash: payout.reference,
    });
    if (!moved) throw new ConflictError("Only an approved withdrawal can start processing.");

    return tx.withdrawal.findUniqueOrThrow({ where: { id: withdrawalId } });
  });

  await notify({
    userId: updated.userId,
    type: "WITHDRAWAL",
    title: "Withdrawal processing",
    message: `Your withdrawal of ${updated.amount.toString()} ${updated.currency} is being processed. This is a demo — no real payout is sent.`,
  });

  await logAudit({
    actorId: admin.id,
    action: "withdrawal.processing",
    targetType: "Withdrawal",
    targetId: withdrawalId,
    metadata: { mockReference: payout.reference },
  });

  return updated;
}

/** Admin: marks a processing withdrawal complete and records the ledger entry. */
export async function completeWithdrawal(withdrawalId: string, txHash?: string, adminNote?: string) {
  const admin = await requireAdmin();

  const withdrawal = await prisma.$transaction(async (tx) => {
    const existing = await tx.withdrawal.findUnique({ where: { id: withdrawalId } });
    if (!existing) throw new NotFoundError("Withdrawal not found.");

    const moved = await transitionStatus(tx, withdrawalId, ["PROCESSING"], "COMPLETED", {
      reviewedById: admin.id,
      reviewedAt: new Date(),
      adminNote: adminNote || null,
      txHash: txHash || existing.txHash,
    });
    if (!moved) throw new ConflictError("Only a processing withdrawal can be marked complete.");

    const updated = await tx.withdrawal.findUniqueOrThrow({ where: { id: withdrawalId } });

    await tx.transaction.create({
      data: {
        userId: existing.userId,
        type: "WITHDRAWAL",
        amount: existing.amount,
        currency: existing.currency,
        status: "COMPLETED",
        relatedWithdrawalId: existing.id,
        note: `Withdrawal completed by admin — fee ${existing.fee.toString()} ${existing.currency}, net ${existing.netAmount.toString()} ${existing.currency}`,
      },
    });

    await notify({
      userId: existing.userId,
      type: "WITHDRAWAL",
      title: "Withdrawal completed",
      message: `Your withdrawal of ${existing.amount.toString()} ${existing.currency} was completed.`,
      client: tx,
    });

    await logAudit({
      actorId: admin.id,
      action: "withdrawal.complete",
      targetType: "Withdrawal",
      targetId: withdrawalId,
      client: tx,
    });

    return updated;
  });

  return withdrawal;
}

/** Admin: rejects a withdrawal before it starts processing. Refunds the held funds. */
export async function rejectWithdrawal(withdrawalId: string, adminNote?: string) {
  const admin = await requireAdmin();

  const withdrawal = await prisma.$transaction(async (tx) => {
    const existing = await tx.withdrawal.findUnique({ where: { id: withdrawalId } });
    if (!existing) throw new NotFoundError("Withdrawal not found.");

    const moved = await transitionStatus(tx, withdrawalId, ["PENDING", "APPROVED"], "REJECTED", {
      reviewedById: admin.id,
      reviewedAt: new Date(),
      adminNote: adminNote || null,
    });
    if (!moved) throw new ConflictError("Only a pending or approved withdrawal can be rejected.");

    await refundHold(existing, tx);
    const updated = await tx.withdrawal.findUniqueOrThrow({ where: { id: withdrawalId } });

    await notify({
      userId: existing.userId,
      type: "WITHDRAWAL",
      title: "Withdrawal rejected",
      message: adminNote
        ? `Your withdrawal request was rejected and the funds were returned to your wallet: ${adminNote}`
        : "Your withdrawal request was rejected and the funds were returned to your wallet.",
      client: tx,
    });

    await logAudit({ actorId: admin.id, action: "withdrawal.reject", targetType: "Withdrawal", targetId: withdrawalId, client: tx });

    return updated;
  });

  return withdrawal;
}

/** Admin: marks a processing withdrawal as failed (e.g. simulated provider failure). Refunds the held funds. */
export async function failWithdrawal(withdrawalId: string, adminNote?: string) {
  const admin = await requireAdmin();

  const withdrawal = await prisma.$transaction(async (tx) => {
    const existing = await tx.withdrawal.findUnique({ where: { id: withdrawalId } });
    if (!existing) throw new NotFoundError("Withdrawal not found.");

    const moved = await transitionStatus(tx, withdrawalId, ["PROCESSING"], "FAILED", {
      reviewedById: admin.id,
      reviewedAt: new Date(),
      adminNote: adminNote || null,
    });
    if (!moved) throw new ConflictError("Only a processing withdrawal can be marked failed.");

    await refundHold(existing, tx);
    const updated = await tx.withdrawal.findUniqueOrThrow({ where: { id: withdrawalId } });

    await notify({
      userId: existing.userId,
      type: "WITHDRAWAL",
      title: "Withdrawal failed",
      message: adminNote
        ? `Your withdrawal could not be completed and the funds were returned to your wallet: ${adminNote}`
        : "Your withdrawal could not be completed and the funds were returned to your wallet.",
      client: tx,
    });

    await logAudit({ actorId: admin.id, action: "withdrawal.fail", targetType: "Withdrawal", targetId: withdrawalId, client: tx });

    return updated;
  });

  return withdrawal;
}

/** Admin: cancels a request before it starts processing. Refunds the held funds. */
export async function cancelWithdrawal(withdrawalId: string, adminNote?: string) {
  const admin = await requireAdmin();

  const withdrawal = await prisma.$transaction(async (tx) => {
    const existing = await tx.withdrawal.findUnique({ where: { id: withdrawalId } });
    if (!existing) throw new NotFoundError("Withdrawal not found.");

    const moved = await transitionStatus(tx, withdrawalId, ["PENDING", "APPROVED"], "CANCELLED", {
      reviewedById: admin.id,
      reviewedAt: new Date(),
      adminNote: adminNote || null,
    });
    if (!moved) throw new ConflictError("Only a pending or approved withdrawal can be cancelled.");

    await refundHold(existing, tx);
    const updated = await tx.withdrawal.findUniqueOrThrow({ where: { id: withdrawalId } });

    await notify({
      userId: existing.userId,
      type: "WITHDRAWAL",
      title: "Withdrawal cancelled",
      message: adminNote
        ? `Your withdrawal request was cancelled and the funds were returned to your wallet: ${adminNote}`
        : "Your withdrawal request was cancelled and the funds were returned to your wallet.",
      client: tx,
    });

    await logAudit({ actorId: admin.id, action: "withdrawal.cancel", targetType: "Withdrawal", targetId: withdrawalId, client: tx });

    return updated;
  });

  return withdrawal;
}
