"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/shared";
import {
  createWithdrawalRequest,
  approveWithdrawal,
  markWithdrawalProcessing,
  completeWithdrawal,
  rejectWithdrawal,
  failWithdrawal,
  cancelWithdrawal,
} from "@/lib/services/withdrawalService";
import type { CreateWithdrawalInput } from "@/lib/validations/withdrawal";

export async function createWithdrawalAction(input: CreateWithdrawalInput) {
  const result = await runAction(() => createWithdrawalRequest(input));
  if ("success" in result) {
    revalidatePath("/dashboard/withdraw");
    revalidatePath("/dashboard/wallet");
    revalidatePath("/dashboard");
  }
  return result;
}

function revalidateWithdrawalAdmin() {
  revalidatePath("/admin/withdrawals");
  revalidatePath("/admin");
}

export async function approveWithdrawalAction(withdrawalId: string, adminNote?: string) {
  const result = await runAction(() => approveWithdrawal(withdrawalId, adminNote));
  if ("success" in result) revalidateWithdrawalAdmin();
  return result;
}

export async function markWithdrawalProcessingAction(withdrawalId: string, adminNote?: string) {
  const result = await runAction(() => markWithdrawalProcessing(withdrawalId, adminNote));
  if ("success" in result) revalidateWithdrawalAdmin();
  return result;
}

export async function completeWithdrawalAction(withdrawalId: string, txHash?: string, adminNote?: string) {
  const result = await runAction(() => completeWithdrawal(withdrawalId, txHash, adminNote));
  if ("success" in result) revalidateWithdrawalAdmin();
  return result;
}

export async function rejectWithdrawalAction(withdrawalId: string, adminNote?: string) {
  const result = await runAction(() => rejectWithdrawal(withdrawalId, adminNote));
  if ("success" in result) revalidateWithdrawalAdmin();
  return result;
}

export async function failWithdrawalAction(withdrawalId: string, adminNote?: string) {
  const result = await runAction(() => failWithdrawal(withdrawalId, adminNote));
  if ("success" in result) revalidateWithdrawalAdmin();
  return result;
}

export async function cancelWithdrawalAction(withdrawalId: string, adminNote?: string) {
  const result = await runAction(() => cancelWithdrawal(withdrawalId, adminNote));
  if ("success" in result) revalidateWithdrawalAdmin();
  return result;
}
