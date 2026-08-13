import "server-only";
import { prisma } from "@/lib/prisma";
import { requireUser, requireAdmin, assertOwnerOrAdmin } from "@/lib/authz";
import { NotFoundError, ConflictError } from "@/lib/errors";
import { createInvestmentSchema, type CreateInvestmentInput } from "@/lib/validations/investment";
import { debitWallet } from "@/lib/services/walletService";
import { notify } from "@/lib/services/notificationService";
import { logAudit } from "@/lib/services/auditService";
import type { Prisma, InvestmentStatus } from "@/generated/prisma/client";

export async function listMyInvestments() {
  const user = await requireUser();
  return prisma.investment.findMany({
    where: { userId: user.id },
    include: { package: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function listAllInvestments(
  params: { status?: InvestmentStatus; search?: string; userId?: string; take?: number } = {},
) {
  await requireAdmin();

  const where: Prisma.InvestmentWhereInput = {
    status: params.status,
    userId: params.userId,
    ...(params.search
      ? {
          OR: [
            { user: { name: { contains: params.search, mode: "insensitive" } } },
            { user: { email: { contains: params.search, mode: "insensitive" } } },
            { package: { name: { contains: params.search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  return prisma.investment.findMany({
    where,
    include: { package: true, user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: params.take ?? 100,
  });
}

export async function getInvestmentById(id: string) {
  const user = await requireUser();
  const investment = await prisma.investment.findUnique({
    where: { id },
    include: { package: true, earnings: { orderBy: { createdAt: "desc" } } },
  });
  if (!investment) throw new NotFoundError("Investment not found.");
  assertOwnerOrAdmin(user, investment.userId);
  return investment;
}

/**
 * Invests from the user's existing (demo) wallet balance into an active
 * package. No real funds move — this only rearranges internal ledger rows.
 */
export async function createInvestment(input: CreateInvestmentInput) {
  const user = await requireUser();
  const data = createInvestmentSchema.parse(input);

  const pkg = await prisma.miningPackage.findUnique({ where: { id: data.packageId } });
  if (!pkg || !pkg.isActive) throw new NotFoundError("Package not found or unavailable.");

  if (data.amount.lessThan(pkg.minAmount) || data.amount.greaterThan(pkg.maxAmount)) {
    throw new ConflictError(
      `Amount must be between ${pkg.minAmount.toString()} and ${pkg.maxAmount.toString()} ${pkg.currency}.`,
    );
  }

  const investment = await prisma.$transaction(async (tx) => {
    try {
      await debitWallet(user.id, pkg.currency, data.amount, tx);
    } catch {
      throw new ConflictError("Insufficient wallet balance. Deposit demo funds first.");
    }

    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + pkg.durationDays * 24 * 60 * 60 * 1000);

    const created = await tx.investment.create({
      data: {
        userId: user.id,
        packageId: pkg.id,
        amount: data.amount,
        currency: pkg.currency,
        currentValue: data.amount,
        startDate,
        endDate,
      },
    });

    await tx.transaction.create({
      data: {
        userId: user.id,
        type: "INVESTMENT",
        amount: data.amount,
        currency: pkg.currency,
        status: "COMPLETED",
        relatedInvestmentId: created.id,
        note: `Invested in ${pkg.name}`,
      },
    });

    await notify({
      userId: user.id,
      type: "INVESTMENT",
      title: "Investment started",
      message: `Your investment of ${data.amount} ${pkg.currency} in ${pkg.name} is now active. This is demo data.`,
      client: tx,
    });

    return created;
  });

  return investment;
}

/** Admin: cancels an active investment. Business rules for refunds/penalties are not finalized — this only updates status for now. */
export async function adminCancelInvestment(investmentId: string) {
  const admin = await requireAdmin();
  const investment = await prisma.investment.findUnique({ where: { id: investmentId } });
  if (!investment) throw new NotFoundError("Investment not found.");
  if (investment.status !== "ACTIVE") throw new ConflictError("Only active investments can be cancelled.");

  const updated = await prisma.investment.update({
    where: { id: investmentId },
    data: { status: "CANCELLED", endDate: new Date() },
  });

  await logAudit({
    actorId: admin.id,
    action: "investment.cancel",
    targetType: "Investment",
    targetId: investmentId,
  });

  await notify({
    userId: investment.userId,
    type: "INVESTMENT",
    title: "Investment cancelled",
    message: "An administrator cancelled one of your investments.",
  });

  return updated;
}
