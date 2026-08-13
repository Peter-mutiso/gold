import "server-only";
import { prisma } from "@/lib/prisma";
import { requireUser, requireAdmin } from "@/lib/authz";
import { NotFoundError, ConflictError } from "@/lib/errors";
import {
  getDepositAddressSchema,
  createDepositSchema,
  type GetDepositAddressInput,
  type CreateDepositInput,
} from "@/lib/validations/deposit";
import { cryptoProvider } from "@/lib/services/cryptoService";
import { creditWallet } from "@/lib/services/walletService";
import { notify } from "@/lib/services/notificationService";
import { logAudit } from "@/lib/services/auditService";
import { Prisma, type DepositStatus } from "@/generated/prisma/client";

function isUniqueConstraintViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function listMyDeposits() {
  const user = await requireUser();
  return prisma.deposit.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
}

export async function listMyDepositAddresses() {
  const user = await requireUser();
  return prisma.depositAddress.findMany({
    where: { userId: user.id },
    orderBy: [{ currency: "asc" }, { network: "asc" }],
  });
}

export async function listAllDeposits(
  params: { status?: DepositStatus; search?: string; userId?: string; take?: number } = {},
) {
  await requireAdmin();

  const where: Prisma.DepositWhereInput = {
    status: params.status,
    userId: params.userId,
    ...(params.search
      ? {
          OR: [
            { user: { name: { contains: params.search, mode: "insensitive" } } },
            { user: { email: { contains: params.search, mode: "insensitive" } } },
            { txHash: { contains: params.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  return prisma.deposit.findMany({
    where,
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: params.take ?? 100,
  });
}

/**
 * Returns the user's standing deposit address for a currency+network,
 * generating one via cryptoProvider the first time it's needed. The
 * address itself is a deterministic mock — see cryptoService.
 */
export async function getOrCreateDepositAddress(input: GetDepositAddressInput) {
  const user = await requireUser();
  const data = getDepositAddressSchema.parse(input);

  const currency = await prisma.supportedCurrency.findUnique({ where: { symbol: data.currency } });
  if (!currency?.isActive) throw new NotFoundError("Currency not available.");

  const network = await prisma.currencyNetwork.findUnique({
    where: { currencySymbol_name: { currencySymbol: data.currency, name: data.network } },
  });
  if (!network?.isActive) throw new NotFoundError("Network not available for this currency.");

  const existing = await prisma.depositAddress.findUnique({
    where: { userId_currency_network: { userId: user.id, currency: data.currency, network: data.network } },
  });
  if (existing) return existing;

  const { address } = await cryptoProvider.generateDepositAddress({
    userId: user.id,
    currency: data.currency,
    network: data.network,
  });

  return prisma.depositAddress.create({
    data: { userId: user.id, currency: data.currency, network: data.network, address },
  });
}

/**
 * Records a deposit claim against the user's standing address. This does
 * NOT credit the wallet or confirm anything on-chain — it only creates a
 * PENDING record for an admin to review (see completeDeposit). No real
 * cryptocurrency is verified or moved by this call.
 */
export async function createDepositRequest(input: CreateDepositInput) {
  const user = await requireUser();
  const data = createDepositSchema.parse(input);

  const address = await getOrCreateDepositAddress({ currency: data.currency, network: data.network });

  // A real chain tx hash is globally unique by construction — the same
  // hash claimed twice (by this user resubmitting, or anyone else, since
  // hashes are public on a real block explorer) must never both become
  // deposit claims an admin could credit. The DB's unique constraint on
  // txHash is what actually enforces this; this check only exists to fail
  // with a clear message instead of a raw constraint-violation error.
  if (data.txHash) {
    const duplicate = await prisma.deposit.findUnique({ where: { txHash: data.txHash } });
    if (duplicate) {
      throw new ConflictError(
        duplicate.userId === user.id
          ? "You've already submitted a deposit with this transaction hash."
          : "This transaction hash has already been claimed on another deposit.",
      );
    }
  }

  let deposit;
  try {
    deposit = await prisma.deposit.create({
      data: {
        userId: user.id,
        amount: data.amount,
        currency: data.currency,
        network: data.network,
        depositAddress: address.address,
        txHash: data.txHash || null,
        proofReference: data.proofReference || null,
      },
    });
  } catch (error) {
    if (isUniqueConstraintViolation(error)) {
      throw new ConflictError("This transaction hash has already been claimed on another deposit.");
    }
    throw error;
  }

  await notify({
    userId: user.id,
    type: "DEPOSIT",
    title: "Deposit submitted",
    message: `Your claim of ${data.amount} ${data.currency} (${data.network}) is pending review. This is a demo — no real funds are involved, and nothing has been verified on-chain.`,
  });

  return deposit;
}

async function requirePendingOrConfirming(depositId: string) {
  const deposit = await prisma.deposit.findUnique({ where: { id: depositId } });
  if (!deposit) throw new NotFoundError("Deposit not found.");
  if (deposit.status !== "PENDING" && deposit.status !== "CONFIRMING") {
    throw new ConflictError("This deposit has already reached a final status.");
  }
  return deposit;
}

/** Admin: flips a deposit from PENDING to CONFIRMING — a status-only step, no wallet effect. */
export async function markDepositConfirming(depositId: string, adminNote?: string) {
  const admin = await requireAdmin();
  const existing = await requirePendingOrConfirming(depositId);
  if (existing.status !== "PENDING") throw new ConflictError("Only pending deposits can move to confirming.");

  const updated = await prisma.deposit.update({
    where: { id: depositId },
    data: { status: "CONFIRMING", reviewedById: admin.id, reviewedAt: new Date(), adminNote: adminNote || null },
  });

  await logAudit({ actorId: admin.id, action: "deposit.confirming", targetType: "Deposit", targetId: depositId });

  return updated;
}

/** Admin: completes a deposit — credits the demo wallet and records the ledger entry. */
export async function completeDeposit(depositId: string, adminNote?: string) {
  const admin = await requireAdmin();

  const deposit = await prisma.$transaction(async (tx) => {
    const existing = await tx.deposit.findUnique({ where: { id: depositId } });
    if (!existing) throw new NotFoundError("Deposit not found.");
    if (existing.status !== "PENDING" && existing.status !== "CONFIRMING") {
      throw new ConflictError("This deposit has already reached a final status.");
    }

    await creditWallet(existing.userId, existing.currency, existing.amount, tx);

    const updated = await tx.deposit.update({
      where: { id: depositId },
      data: {
        status: "COMPLETED",
        reviewedById: admin.id,
        reviewedAt: new Date(),
        adminNote: adminNote || null,
      },
    });

    await tx.transaction.create({
      data: {
        userId: existing.userId,
        type: "DEPOSIT",
        amount: existing.amount,
        currency: existing.currency,
        status: "COMPLETED",
        relatedDepositId: existing.id,
        note: "Deposit completed by admin",
      },
    });

    await notify({
      userId: existing.userId,
      type: "DEPOSIT",
      title: "Deposit completed",
      message: `Your deposit of ${existing.amount.toString()} ${existing.currency} was completed and credited to your demo wallet.`,
      client: tx,
    });

    await logAudit({
      actorId: admin.id,
      action: "deposit.complete",
      targetType: "Deposit",
      targetId: depositId,
      client: tx,
    });

    return updated;
  });

  return deposit;
}

/** Admin: marks a deposit as failed (e.g. funds never arrived). No wallet effect. */
export async function failDeposit(depositId: string, adminNote?: string) {
  const admin = await requireAdmin();
  await requirePendingOrConfirming(depositId);

  const updated = await prisma.deposit.update({
    where: { id: depositId },
    data: { status: "FAILED", reviewedById: admin.id, reviewedAt: new Date(), adminNote: adminNote || null },
  });

  await notify({
    userId: updated.userId,
    type: "DEPOSIT",
    title: "Deposit failed",
    message: adminNote
      ? `Your deposit could not be completed: ${adminNote}`
      : "Your deposit could not be completed.",
  });

  await logAudit({ actorId: admin.id, action: "deposit.fail", targetType: "Deposit", targetId: depositId });

  return updated;
}

/** Admin: cancels a deposit claim (e.g. duplicate or submitted in error). No wallet effect. */
export async function cancelDeposit(depositId: string, adminNote?: string) {
  const admin = await requireAdmin();
  await requirePendingOrConfirming(depositId);

  const updated = await prisma.deposit.update({
    where: { id: depositId },
    data: { status: "CANCELLED", reviewedById: admin.id, reviewedAt: new Date(), adminNote: adminNote || null },
  });

  await notify({
    userId: updated.userId,
    type: "DEPOSIT",
    title: "Deposit cancelled",
    message: adminNote ? `Your deposit was cancelled: ${adminNote}` : "Your deposit was cancelled.",
  });

  await logAudit({ actorId: admin.id, action: "deposit.cancel", targetType: "Deposit", targetId: depositId });

  return updated;
}
