import "server-only";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authz";
import { NotFoundError, ConflictError } from "@/lib/errors";
import {
  currencySchemaInput,
  networkSchemaInput,
  type CurrencyInput,
  type NetworkInput,
} from "@/lib/validations/settings";
import { logAudit } from "@/lib/services/auditService";
import type { Prisma } from "@/generated/prisma/client";

export async function listCurrencies() {
  await requireAdmin();
  return prisma.supportedCurrency.findMany({ orderBy: [{ sortOrder: "asc" }, { symbol: "asc" }] });
}

export async function listActiveCurrencies() {
  return prisma.supportedCurrency.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { symbol: "asc" }],
  });
}

/** Active currencies paired with their active networks — what the deposit page's selectors are built from. */
export async function listActiveCurrenciesWithNetworks() {
  const currencies = await listActiveCurrencies();
  const networks = await prisma.currencyNetwork.findMany({
    where: { isActive: true, currencySymbol: { in: currencies.map((c) => c.symbol) } },
    orderBy: { name: "asc" },
  });

  return currencies.map((currency) => ({
    ...currency,
    networks: networks.filter((n) => n.currencySymbol === currency.symbol),
  }));
}

export async function createCurrency(input: CurrencyInput) {
  const admin = await requireAdmin();
  const data = currencySchemaInput.parse(input);

  const existing = await prisma.supportedCurrency.findUnique({ where: { symbol: data.symbol } });
  if (existing) throw new ConflictError("This currency symbol already exists.");

  const currency = await prisma.supportedCurrency.create({
    data: {
      symbol: data.symbol,
      name: data.name,
      isActive: data.isActive ?? false,
    },
  });

  await logAudit({
    actorId: admin.id,
    action: "currency.create",
    targetType: "SupportedCurrency",
    targetId: currency.id,
  });

  return currency;
}

export async function setCurrencyActive(id: string, isActive: boolean) {
  const admin = await requireAdmin();
  const currency = await prisma.supportedCurrency.findUnique({ where: { id } });
  if (!currency) throw new NotFoundError("Currency not found.");

  const updated = await prisma.supportedCurrency.update({ where: { id }, data: { isActive } });

  await logAudit({
    actorId: admin.id,
    action: isActive ? "currency.activate" : "currency.deactivate",
    targetType: "SupportedCurrency",
    targetId: id,
  });

  return updated;
}

export async function listNetworks() {
  await requireAdmin();
  return prisma.currencyNetwork.findMany({ orderBy: [{ currencySymbol: "asc" }, { name: "asc" }] });
}

/** Internal use — the withdrawal flow reads limits/fee from here. Returns null if the network isn't active. */
export async function getActiveNetwork(currencySymbol: string, name: string) {
  const network = await prisma.currencyNetwork.findUnique({
    where: { currencySymbol_name: { currencySymbol, name } },
  });
  if (!network?.isActive) return null;
  return network;
}

export async function createNetwork(input: NetworkInput) {
  const admin = await requireAdmin();
  const data = networkSchemaInput.parse(input);

  const currency = await prisma.supportedCurrency.findUnique({ where: { symbol: data.currencySymbol } });
  if (!currency) throw new NotFoundError("Currency not found.");

  const existing = await prisma.currencyNetwork.findUnique({
    where: { currencySymbol_name: { currencySymbol: data.currencySymbol, name: data.name } },
  });
  if (existing) throw new ConflictError("This network already exists for this currency.");

  const network = await prisma.currencyNetwork.create({
    data: {
      currencySymbol: data.currencySymbol,
      name: data.name,
      minConfirmations: data.minConfirmations ?? 1,
      isActive: data.isActive ?? false,
      minWithdrawal: data.minWithdrawal,
      maxWithdrawal: data.maxWithdrawal,
      withdrawalFee: data.withdrawalFee ?? 0,
    },
  });

  await logAudit({
    actorId: admin.id,
    action: "network.create",
    targetType: "CurrencyNetwork",
    targetId: network.id,
    metadata: { currency: data.currencySymbol, network: data.name },
  });

  return network;
}

export async function updateNetwork(id: string, input: NetworkInput) {
  const admin = await requireAdmin();
  const data = networkSchemaInput.parse(input);

  const existing = await prisma.currencyNetwork.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Network not found.");

  const network = await prisma.currencyNetwork.update({
    where: { id },
    data: {
      minConfirmations: data.minConfirmations ?? existing.minConfirmations,
      minWithdrawal: data.minWithdrawal,
      maxWithdrawal: data.maxWithdrawal,
      withdrawalFee: data.withdrawalFee ?? 0,
    },
  });

  await logAudit({
    actorId: admin.id,
    action: "network.update",
    targetType: "CurrencyNetwork",
    targetId: id,
  });

  return network;
}

export async function setNetworkActive(id: string, isActive: boolean) {
  const admin = await requireAdmin();
  const network = await prisma.currencyNetwork.findUnique({ where: { id } });
  if (!network) throw new NotFoundError("Network not found.");

  const updated = await prisma.currencyNetwork.update({ where: { id }, data: { isActive } });

  await logAudit({
    actorId: admin.id,
    action: isActive ? "network.activate" : "network.deactivate",
    targetType: "CurrencyNetwork",
    targetId: id,
  });

  return updated;
}

export async function getSetting(key: string) {
  return prisma.platformSetting.findUnique({ where: { key } });
}

export async function listSettings() {
  await requireAdmin();
  return prisma.platformSetting.findMany({ orderBy: { key: "asc" } });
}

export async function upsertSetting(key: string, value: Prisma.InputJsonValue, description?: string) {
  const admin = await requireAdmin();

  const setting = await prisma.platformSetting.upsert({
    where: { key },
    update: { value, description },
    create: { key, value, description },
  });

  await logAudit({
    actorId: admin.id,
    action: "setting.update",
    targetType: "PlatformSetting",
    targetId: key,
  });

  return setting;
}

export async function isDemoModeEnabled() {
  const setting = await getSetting("demoMode");
  if (!setting) return true; // fail safe: treat missing config as demo mode
  return setting.value === true;
}
