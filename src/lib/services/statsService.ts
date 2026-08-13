import "server-only";
import { prisma } from "@/lib/prisma";
import { requireUser, requireAdmin } from "@/lib/authz";

export async function getMyDashboardStats() {
  const user = await requireUser();

  const wallets = await prisma.wallet.findMany({ where: { userId: user.id } });
  const activeInvestments = await prisma.investment.count({
    where: { userId: user.id, status: "ACTIVE" },
  });
  const pendingRequests = await prisma.transaction.count({
    where: { userId: user.id, status: "PENDING" },
  });

  return { wallets, activeInvestments, pendingRequests };
}

type CurrencyAmount = { currency: string; amount: string };

function toCurrencyAmounts(
  groups: { currency: string; _sum: { amount: import("@/generated/prisma/client").Prisma.Decimal | null } }[],
): CurrencyAmount[] {
  return groups
    .filter((g) => g._sum.amount && !g._sum.amount.isZero())
    .map((g) => ({ currency: g.currency, amount: g._sum.amount!.toString() }));
}

/**
 * Everything the investor dashboard home page needs, in one place so the
 * page component stays presentation-only. All amounts are demo wallet/ledger
 * values — see the DEMO badges throughout the UI.
 */
export async function getMyDashboardSummary() {
  const user = await requireUser();

  const wallets = await prisma.wallet.findMany({
    where: { userId: user.id },
    orderBy: { currency: "asc" },
  });

  const investedGroups = await prisma.investment.groupBy({
    by: ["currency"],
    where: { userId: user.id, status: { in: ["ACTIVE", "COMPLETED"] } },
    _sum: { amount: true, totalEarned: true },
  });
  const totalInvested = toCurrencyAmounts(investedGroups);
  const miningEarnings = investedGroups
    .filter((g) => g._sum.totalEarned && !g._sum.totalEarned.isZero())
    .map((g) => ({ currency: g.currency, amount: g._sum.totalEarned!.toString() }));

  const withdrawnGroups = await prisma.withdrawal.groupBy({
    by: ["currency"],
    where: { userId: user.id, status: "APPROVED" },
    _sum: { amount: true },
  });
  const totalWithdrawn = toCurrencyAmounts(withdrawnGroups);

  const activeInvestments = await prisma.investment.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    include: { package: true },
    orderBy: { startDate: "desc" },
  });

  const recentTransactions = await prisma.transaction.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 6,
  });

  const earnings = await prisma.earning.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    select: { createdAt: true, amount: true },
  });

  const investments = await prisma.investment.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    select: { createdAt: true, amount: true },
  });

  return {
    wallets,
    totalInvested,
    miningEarnings,
    totalWithdrawn,
    activeInvestments,
    recentTransactions,
    earningsOverTime: earnings.map((e) => ({
      date: e.createdAt.toISOString(),
      amount: e.amount.toNumber(),
    })),
    investmentHistory: investments.map((i) => ({
      date: i.createdAt.toISOString(),
      amount: i.amount.toNumber(),
    })),
  };
}

/** Everything the Wallet page needs, in one place. */
export async function getMyWalletSummary() {
  const user = await requireUser();

  const wallets = await prisma.wallet.findMany({
    where: { userId: user.id },
    orderBy: { currency: "asc" },
  });

  const depositedGroups = await prisma.deposit.groupBy({
    by: ["currency"],
    where: { userId: user.id, status: "COMPLETED" },
    _sum: { amount: true },
  });
  const totalDeposited = toCurrencyAmounts(depositedGroups);

  const withdrawnGroups = await prisma.withdrawal.groupBy({
    by: ["currency"],
    where: { userId: user.id, status: "APPROVED" },
    _sum: { amount: true },
  });
  const totalWithdrawn = toCurrencyAmounts(withdrawnGroups);

  const addresses = await prisma.depositAddress.findMany({
    where: { userId: user.id },
    orderBy: [{ currency: "asc" }, { network: "asc" }],
  });

  const supportedCurrencies = await prisma.supportedCurrency.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  return { wallets, totalDeposited, totalWithdrawn, addresses, supportedCurrencies };
}

/**
 * Everything the admin overview page needs. All currency totals are
 * grouped by currency (a platform with multiple SupportedCurrency rows has
 * no single "total" to sum to) — the page renders each as its own line via
 * formatCurrencyList.
 */
export async function getAdminOverviewStats() {
  await requireAdmin();

  const userCount = await prisma.user.count();
  const activeInvestments = await prisma.investment.count({ where: { status: "ACTIVE" } });
  const pendingDeposits = await prisma.deposit.count({ where: { status: "PENDING" } });
  const pendingWithdrawals = await prisma.withdrawal.count({ where: { status: "PENDING" } });
  const activePackages = await prisma.miningPackage.count({ where: { isActive: true, isArchived: false } });

  const depositedGroups = await prisma.deposit.groupBy({
    by: ["currency"],
    where: { status: "COMPLETED" },
    _sum: { amount: true },
  });
  const totalDeposited = toCurrencyAmounts(depositedGroups);

  const investedGroups = await prisma.investment.groupBy({
    by: ["currency"],
    where: { status: { in: ["ACTIVE", "COMPLETED"] } },
    _sum: { amount: true },
  });
  const totalInvested = toCurrencyAmounts(investedGroups);

  const earningGroups = await prisma.earning.groupBy({
    by: ["currency"],
    _sum: { amount: true },
  });
  const totalEarnings = toCurrencyAmounts(earningGroups);

  const recentTransactions = await prisma.transaction.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  return {
    userCount,
    activeInvestments,
    pendingDeposits,
    pendingWithdrawals,
    activePackages,
    totalDeposited,
    totalInvested,
    totalEarnings,
    recentTransactions,
  };
}
