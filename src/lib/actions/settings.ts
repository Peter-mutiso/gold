"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/shared";
import {
  createCurrency,
  setCurrencyActive,
  createNetwork,
  updateNetwork,
  setNetworkActive,
  upsertSetting,
} from "@/lib/services/settingsService";
import type { CurrencyInput, NetworkInput } from "@/lib/validations/settings";
import type { Prisma } from "@/generated/prisma/client";

function revalidateCurrencySurfaces() {
  revalidatePath("/admin/settings");
  revalidatePath("/packages");
  revalidatePath("/dashboard/deposit");
  revalidatePath("/dashboard/wallet");
}

export async function createCurrencyAction(input: CurrencyInput) {
  const result = await runAction(() => createCurrency(input));
  if ("success" in result) revalidateCurrencySurfaces();
  return result;
}

export async function setCurrencyActiveAction(id: string, isActive: boolean) {
  const result = await runAction(() => setCurrencyActive(id, isActive));
  if ("success" in result) revalidateCurrencySurfaces();
  return result;
}

export async function createNetworkAction(input: NetworkInput) {
  const result = await runAction(() => createNetwork(input));
  if ("success" in result) revalidateCurrencySurfaces();
  return result;
}

export async function updateNetworkAction(id: string, input: NetworkInput) {
  const result = await runAction(() => updateNetwork(id, input));
  if ("success" in result) revalidateCurrencySurfaces();
  return result;
}

export async function setNetworkActiveAction(id: string, isActive: boolean) {
  const result = await runAction(() => setNetworkActive(id, isActive));
  if ("success" in result) revalidateCurrencySurfaces();
  return result;
}

export async function upsertSettingAction(
  key: string,
  value: Prisma.InputJsonValue,
  description?: string,
) {
  const result = await runAction(() => upsertSetting(key, value, description));
  if ("success" in result) revalidatePath("/admin/settings");
  return result;
}
