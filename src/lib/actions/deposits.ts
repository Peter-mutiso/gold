"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/shared";
import {
  createDepositRequest,
  getOrCreateDepositAddress,
  markDepositConfirming,
  completeDeposit,
  failDeposit,
  cancelDeposit,
} from "@/lib/services/depositService";
import type { CreateDepositInput, GetDepositAddressInput } from "@/lib/validations/deposit";

export async function getDepositAddressAction(input: GetDepositAddressInput) {
  return runAction(() => getOrCreateDepositAddress(input));
}

export async function createDepositAction(input: CreateDepositInput) {
  const result = await runAction(() => createDepositRequest(input));
  if ("success" in result) {
    revalidatePath("/dashboard/deposit");
    revalidatePath("/dashboard/wallet");
    revalidatePath("/dashboard");
  }
  return result;
}

function revalidateDepositAdmin() {
  revalidatePath("/admin/deposits");
  revalidatePath("/admin");
}

export async function markDepositConfirmingAction(depositId: string, adminNote?: string) {
  const result = await runAction(() => markDepositConfirming(depositId, adminNote));
  if ("success" in result) revalidateDepositAdmin();
  return result;
}

export async function completeDepositAction(depositId: string, adminNote?: string) {
  const result = await runAction(() => completeDeposit(depositId, adminNote));
  if ("success" in result) revalidateDepositAdmin();
  return result;
}

export async function failDepositAction(depositId: string, adminNote?: string) {
  const result = await runAction(() => failDeposit(depositId, adminNote));
  if ("success" in result) revalidateDepositAdmin();
  return result;
}

export async function cancelDepositAction(depositId: string, adminNote?: string) {
  const result = await runAction(() => cancelDeposit(depositId, adminNote));
  if ("success" in result) revalidateDepositAdmin();
  return result;
}
