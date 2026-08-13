import "server-only";
import { prisma } from "@/lib/prisma";
import { requireUser, requireAdmin, assertOwnerOrAdmin } from "@/lib/authz";
import { NotFoundError, ConflictError } from "@/lib/errors";
import { creditEarningSchema, type CreditEarningInput } from "@/lib/validations/earning";
import { earningsProvider } from "@/lib/services/earningsProvider";
import { creditWallet } from "@/lib/services/walletService";
import { notify } from "@/lib/services/notificationService";
import { logAudit } from "@/lib/services/auditService";
import { Prisma, type EarningSchedule } from "@/generated/prisma/client";
import { cuidSchema } from "@/lib/validations/shared";
import { isZeroOrNegative } from "@/lib/money";

export async function listMyEarnings() {
  const user = await requireUser();
  return prisma.earning.findMany({
    where: { userId: user.id },
    include: { investment: { include: { package: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function listEarningsForInvestment(investmentId: string) {
  const user = await requireUser();
  const investment = await prisma.investment.findUnique({ where: { id: investmentId } });
  if (!investment) throw new NotFoundError("Investment not found.");
  assertOwnerOrAdmin(user, investment.userId);

  return prisma.earning.findMany({ where: { investmentId }, orderBy: { createdAt: "desc" } });
}

/** Admin: every earning credited across the platform — the audit trail for "what got paid and by what method". */
export async function listAllEarnings(
  params: { method?: string; search?: string; userId?: string; take?: number } = {},
) {
  await requireAdmin();

  const where: Prisma.EarningWhereInput = {
    method: params.method,
    userId: params.userId,
    ...(params.search
      ? {
          OR: [
            { user: { name: { contains: params.search, mode: "insensitive" } } },
            { user: { email: { contains: params.search, mode: "insensitive" } } },
            { investment: { package: { name: { contains: params.search, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };

  return prisma.earning.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true } },
      investment: { include: { package: { select: { id: true, name: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: params.take ?? 100,
  });
}

/**
 * Admin-triggered manual demo earning credit against an active investment
 * — a free-typed amount, distinct from the engine's computed runs below.
 * Exists so the earning/wallet/ledger flow can be demonstrated or
 * corrected by hand; still fully audited and still only admin-callable.
 */
export async function creditEarning(input: CreditEarningInput) {
  const admin = await requireAdmin();
  const data = creditEarningSchema.parse(input);

  const investment = await prisma.investment.findUnique({ where: { id: data.investmentId } });
  if (!investment) throw new NotFoundError("Investment not found.");
  if (investment.status !== "ACTIVE") throw new ConflictError("Only active investments can earn.");

  const earning = await prisma.$transaction(async (tx) => {
    const created = await tx.earning.create({
      data: {
        userId: investment.userId,
        investmentId: investment.id,
        amount: data.amount,
        currency: investment.currency,
        note: data.note || "Manual demo earning credited by admin",
        method: "MANUAL",
        isDemo: true,
      },
    });

    await tx.investment.update({
      where: { id: investment.id },
      data: { totalEarned: { increment: data.amount } },
    });

    await creditWallet(investment.userId, investment.currency, data.amount, tx);

    await tx.transaction.create({
      data: {
        userId: investment.userId,
        type: "EARNING",
        amount: data.amount,
        currency: investment.currency,
        status: "COMPLETED",
        relatedInvestmentId: investment.id,
        note: data.note || "Earning credited by admin",
      },
    });

    await notify({
      userId: investment.userId,
      type: "EARNING",
      title: "Earning credited",
      message: `You earned ${data.amount} ${investment.currency} on one of your investments. This is demo data.`,
      client: tx,
    });

    await logAudit({
      actorId: admin.id,
      action: "earning.credit",
      targetType: "Investment",
      targetId: investment.id,
      metadata: { amount: data.amount.toString(), currency: investment.currency },
      client: tx,
    });

    return created;
  });

  return earning;
}

// ---------------------------------------------------------------------------
// Earnings engine — server-computed, provider-driven, schedule-aware runs.
// No caller (admin action or cron route) may pass an amount; the amount is
// always whatever earningsProvider.calculate() returns for the package's
// configured method. This is the sole path that makes "unauthorized
// modification / client-side manipulation" of an earning amount structurally
// impossible — there is no parameter for it.
// ---------------------------------------------------------------------------

export type EarningRunResult =
  | { credited: true; earning: Awaited<ReturnType<typeof prisma.earning.create>>; matured: boolean }
  | { credited: false; reason: string };

/**
 * Resolves the schedule period `asOf` falls into, clamped to the
 * investment's active window [startDate, endDate]. END_OF_TERM is a
 * special case handled by the caller before this is even invoked — see
 * runEarningsForInvestmentInternal — since its "period" only exists once
 * the investment has matured.
 */
function computeEarningPeriod(
  schedule: EarningSchedule,
  investment: { startDate: Date; endDate: Date | null },
  asOf: Date,
): { start: Date; end: Date } {
  let start: Date;
  let end: Date;

  switch (schedule) {
    case "WEEKLY": {
      const dayOfWeek = asOf.getUTCDay(); // 0 = Sunday
      const diffToMonday = (dayOfWeek + 6) % 7;
      start = new Date(Date.UTC(asOf.getUTCFullYear(), asOf.getUTCMonth(), asOf.getUTCDate() - diffToMonday));
      end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
      break;
    }
    case "MONTHLY": {
      start = new Date(Date.UTC(asOf.getUTCFullYear(), asOf.getUTCMonth(), 1));
      end = new Date(Date.UTC(asOf.getUTCFullYear(), asOf.getUTCMonth() + 1, 1));
      break;
    }
    case "END_OF_TERM": {
      start = investment.startDate;
      end = investment.endDate ?? asOf;
      break;
    }
    case "DAILY":
    default: {
      start = new Date(Date.UTC(asOf.getUTCFullYear(), asOf.getUTCMonth(), asOf.getUTCDate()));
      end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
      break;
    }
  }

  if (start < investment.startDate) start = investment.startDate;
  if (investment.endDate && end > investment.endDate) end = investment.endDate;
  if (investment.endDate && start > investment.endDate) start = investment.endDate;

  return { start, end };
}

function isUniqueConstraintViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

/**
 * The engine's core. Computes and — if the provider returns a positive
 * amount — credits exactly one schedule period for one investment.
 * Idempotent per period: a second call for a period already recorded
 * fails with a ConflictError from the (investmentId, periodStart) unique
 * constraint, not a silent double-credit. Also the single place that
 * transitions an investment to COMPLETED once it passes its endDate, so no
 * further earnings can ever be recorded against it.
 */
async function runEarningsForInvestmentInternal(
  investmentId: string,
  actorId: string | null,
  asOf: Date,
): Promise<EarningRunResult> {
  const investment = await prisma.investment.findUnique({
    where: { id: investmentId },
    include: { package: true },
  });
  if (!investment) throw new NotFoundError("Investment not found.");

  if (investment.status !== "ACTIVE") {
    return { credited: false, reason: `Investment is ${investment.status.toLowerCase()}; no further earnings can be recorded.` };
  }

  const matured = investment.endDate !== null && asOf >= investment.endDate;

  // END_OF_TERM pays exactly once, at maturity — nothing is due before then.
  if (investment.package.earningSchedule === "END_OF_TERM" && !matured) {
    return {
      credited: false,
      reason: `END_OF_TERM package — nothing is due until this investment matures${
        investment.endDate ? ` on ${investment.endDate.toISOString()}` : ""
      }.`,
    };
  }

  const period = computeEarningPeriod(investment.package.earningSchedule, investment, asOf);

  const result = await earningsProvider.calculate({
    investment: {
      id: investment.id,
      amount: investment.amount,
      currency: investment.currency,
      startDate: investment.startDate,
      endDate: investment.endDate,
    },
    package: {
      id: investment.package.id,
      earningMethod: investment.package.earningMethod,
      earningSchedule: investment.package.earningSchedule,
      fixedEarningAmount: investment.package.fixedEarningAmount,
      dailyReturnRate: investment.package.dailyReturnRate,
      durationDays: investment.package.durationDays,
      config: (investment.package.config as Record<string, unknown>) ?? {},
    },
    period,
    asOf,
  });

  if (isZeroOrNegative(result.amount)) {
    if (matured) {
      await prisma.$transaction(async (tx) => {
        await tx.investment.update({ where: { id: investment.id }, data: { status: "COMPLETED" } });
        await logAudit({
          actorId,
          action: "investment.mature",
          targetType: "Investment",
          targetId: investment.id,
          metadata: { finalEarning: false },
          client: tx,
        });
      });
    }
    return { credited: false, reason: result.explanation };
  }

  try {
    const earning = await prisma.$transaction(async (tx) => {
      const created = await tx.earning.create({
        data: {
          userId: investment.userId,
          investmentId: investment.id,
          amount: result.amount,
          currency: investment.currency,
          note: result.explanation,
          method: result.method,
          periodStart: period.start,
          periodEnd: period.end,
          isDemo: result.isDemo,
        },
      });

      await tx.investment.update({
        where: { id: investment.id },
        data: {
          totalEarned: { increment: result.amount },
          ...(matured ? { status: "COMPLETED" as const } : {}),
        },
      });

      await creditWallet(investment.userId, investment.currency, result.amount, tx);

      await tx.transaction.create({
        data: {
          userId: investment.userId,
          type: "EARNING",
          amount: result.amount,
          currency: investment.currency,
          status: "COMPLETED",
          relatedInvestmentId: investment.id,
          note: `${result.method} demo earning — ${result.explanation}`,
        },
      });

      await notify({
        userId: investment.userId,
        type: "EARNING",
        title: "Earning credited",
        message: `You earned ${result.amount} ${investment.currency}. ${result.explanation}`,
        client: tx,
      });

      await logAudit({
        actorId,
        action: "earning.engine_credit",
        targetType: "Investment",
        targetId: investment.id,
        metadata: {
          amount: result.amount.toString(),
          method: result.method,
          periodStart: period.start.toISOString(),
          periodEnd: period.end.toISOString(),
          isDemo: result.isDemo,
        },
        client: tx,
      });

      if (matured) {
        await logAudit({
          actorId,
          action: "investment.mature",
          targetType: "Investment",
          targetId: investment.id,
          metadata: { finalEarning: true },
          client: tx,
        });
      }

      return created;
    });

    return { credited: true, earning, matured };
  } catch (error) {
    if (isUniqueConstraintViolation(error)) {
      throw new ConflictError("An earning for this period has already been recorded for this investment.");
    }
    throw error;
  }
}

async function runEarningsCycleInternal(actorId: string | null, asOf: Date) {
  const investments = await prisma.investment.findMany({
    where: { status: "ACTIVE" },
    select: { id: true },
  });

  const results: Array<{ investmentId: string } & EarningRunResult> = [];
  for (const inv of investments) {
    try {
      const result = await runEarningsForInvestmentInternal(inv.id, actorId, asOf);
      results.push({ investmentId: inv.id, ...result });
    } catch (error) {
      results.push({
        investmentId: inv.id,
        credited: false,
        reason: error instanceof Error ? error.message : "Unknown error running the earnings engine.",
      });
    }
  }
  return results;
}

/** Runs the engine for one investment, as an admin. */
export async function runEarningsForInvestment(investmentId: string, opts: { asOf?: Date } = {}) {
  const admin = await requireAdmin();
  const id = cuidSchema.parse(investmentId);
  return runEarningsForInvestmentInternal(id, admin.id, opts.asOf ?? new Date());
}

/** Runs the engine across every active investment, as an admin. */
export async function runEarningsCycle(opts: { asOf?: Date } = {}) {
  const admin = await requireAdmin();
  return runEarningsCycleInternal(admin.id, opts.asOf ?? new Date());
}

/**
 * System-triggered variant with no admin session — for a future scheduler
 * (see src/app/api/cron/run-earnings/route.ts) to call directly. No route
 * or cron currently invokes this; wiring one up is the only step left once
 * the client approves running the engine on a real timer.
 */
export async function runEarningsCycleAsSystem(asOf: Date = new Date()) {
  return runEarningsCycleInternal(null, asOf);
}
