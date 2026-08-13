// Local/dev seed data only. Everything here is clearly placeholder — no real
// financial rules, currencies, or package terms have been approved by the
// client yet. Safe to re-run (idempotent via upsert).

import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const DEMO_PASSWORD = "ChangeMe123!";

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      name: "Demo Admin",
      passwordHash,
      role: "ADMIN",
      kycStatus: "APPROVED",
    },
  });

  const investor = await prisma.user.upsert({
    where: { email: "investor@example.com" },
    update: {},
    create: {
      email: "investor@example.com",
      name: "Demo Investor",
      passwordHash,
      role: "USER",
    },
  });

  await prisma.profile.upsert({
    where: { userId: investor.id },
    update: {},
    create: {
      userId: investor.id,
      country: "Kenya",
      bio: "Demo account for exploring the platform.",
    },
  });

  // Small starting demo balance so the dashboard/investment flow can be
  // exercised without first submitting a deposit request.
  await prisma.wallet.upsert({
    where: { userId_currency: { userId: investor.id, currency: "USDT" } },
    update: {},
    create: { userId: investor.id, currency: "USDT", balance: 500 },
  });

  await prisma.supportedCurrency.upsert({
    where: { symbol: "USDT" },
    update: {},
    create: {
      symbol: "USDT",
      name: "Tether (placeholder)",
      isActive: true,
      sortOrder: 1,
    },
  });

  await prisma.supportedCurrency.upsert({
    where: { symbol: "BTC" },
    update: {},
    create: {
      symbol: "BTC",
      name: "Bitcoin (placeholder)",
      isActive: false,
      sortOrder: 2,
    },
  });

  await prisma.currencyNetwork.upsert({
    where: { currencySymbol_name: { currencySymbol: "USDT", name: "TRC20" } },
    update: { minWithdrawal: 10, maxWithdrawal: 5000, withdrawalFee: 1 },
    create: {
      currencySymbol: "USDT",
      name: "TRC20",
      isActive: true,
      minConfirmations: 1,
      minWithdrawal: 10,
      maxWithdrawal: 5000,
      withdrawalFee: 1,
    },
  });

  await prisma.currencyNetwork.upsert({
    where: { currencySymbol_name: { currencySymbol: "USDT", name: "ERC20" } },
    update: { minWithdrawal: 20, maxWithdrawal: 5000, withdrawalFee: 5 },
    create: {
      currencySymbol: "USDT",
      name: "ERC20",
      isActive: true,
      minConfirmations: 12,
      minWithdrawal: 20,
      maxWithdrawal: 5000,
      withdrawalFee: 5,
    },
  });

  await prisma.currencyNetwork.upsert({
    where: { currencySymbol_name: { currencySymbol: "BTC", name: "Bitcoin" } },
    update: { minWithdrawal: 0.001, maxWithdrawal: 2, withdrawalFee: 0.0005 },
    create: {
      currencySymbol: "BTC",
      name: "Bitcoin",
      isActive: false,
      minConfirmations: 2,
      minWithdrawal: 0.001,
      maxWithdrawal: 2,
      withdrawalFee: 0.0005,
    },
  });

  await prisma.miningPackage.upsert({
    where: { slug: "demo-starter" },
    update: {
      earningMethod: "PERCENTAGE",
      earningSchedule: "DAILY",
      dailyReturnRate: 0.5,
    },
    create: {
      name: "Starter (Demo)",
      slug: "demo-starter",
      description: "Placeholder package — terms not final.",
      minAmount: 100,
      maxAmount: 1000,
      durationDays: 30,
      currency: "USDT",
      hashratePower: "15 TH/s",
      isActive: true,
      isDemo: true,
      featured: true,
      sortOrder: 1,
      // Demo-only: 0.5%/day is an admin-set placeholder rate, not a
      // client-approved return. See earningsProvider.ts.
      earningMethod: "PERCENTAGE",
      earningSchedule: "DAILY",
      dailyReturnRate: 0.5,
      config: { note: "Not final — awaiting client-approved earning formula." },
    },
  });

  await prisma.miningPackage.upsert({
    where: { slug: "demo-growth" },
    update: {
      earningMethod: "FIXED",
      earningSchedule: "WEEKLY",
      fixedEarningAmount: 25,
    },
    create: {
      name: "Growth (Demo)",
      slug: "demo-growth",
      description: "Placeholder package — terms not final.",
      minAmount: 1000,
      maxAmount: 10000,
      durationDays: 90,
      currency: "USDT",
      hashratePower: "60 TH/s",
      isActive: true,
      isDemo: true,
      sortOrder: 2,
      // Demo-only: a flat 25 USDT/week placeholder, not a client-approved amount.
      earningMethod: "FIXED",
      earningSchedule: "WEEKLY",
      fixedEarningAmount: 25,
      config: { note: "Not final — awaiting client-approved earning formula." },
    },
  });

  // Inactive on purpose — exercises the "disabled packages aren't
  // purchasable" path (not listed, and direct-URL access 404s).
  await prisma.miningPackage.upsert({
    where: { slug: "demo-retired" },
    update: {},
    create: {
      name: "Retired (Demo)",
      slug: "demo-retired",
      description: "Placeholder package kept inactive for testing.",
      minAmount: 100,
      maxAmount: 500,
      durationDays: 14,
      currency: "USDT",
      isActive: false,
      isDemo: true,
      sortOrder: 3,
      config: { note: "Not final — awaiting client-approved earning formula." },
    },
  });

  await prisma.depositAddress.upsert({
    where: { userId_currency_network: { userId: investor.id, currency: "USDT", network: "TRC20" } },
    update: {},
    create: {
      userId: investor.id,
      currency: "USDT",
      network: "TRC20",
      address: "DEMO-USDT-TRC20-SEEDADDRESS0001",
    },
  });

  await prisma.platformSetting.upsert({
    where: { key: "demoMode" },
    update: {},
    create: {
      key: "demoMode",
      value: true,
      description: "When true, the platform blocks any real-money flows.",
    },
  });

  console.log("Seed complete.");
  console.log(`  Admin login:    admin@example.com / ${DEMO_PASSWORD}`);
  console.log(`  Investor login: investor@example.com / ${DEMO_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
