"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/shared";
import { creditEarning, runEarningsForInvestment, runEarningsCycle } from "@/lib/services/earningService";
import type { CreditEarningInput } from "@/lib/validations/earning";

function revalidateEarningSurfaces() {
  revalidatePath("/admin/investments");
  revalidatePath("/dashboard/my-mining");
  revalidatePath("/dashboard/earnings");
  revalidatePath("/dashboard");
}

export async function creditEarningAction(input: CreditEarningInput) {
  const result = await runAction(() => creditEarning(input));
  if ("success" in result) revalidateEarningSurfaces();
  return result;
}

/** Runs the earnings engine for a single investment — the amount is always server-computed by earningsProvider, never client-supplied. */
export async function runEarningForInvestmentAction(investmentId: string) {
  const result = await runAction(() => runEarningsForInvestment(investmentId));
  if ("success" in result) revalidateEarningSurfaces();
  return result;
}

/** Runs the earnings engine across every active investment in one pass. */
export async function runEarningsCycleAction() {
  const result = await runAction(() => runEarningsCycle());
  if ("success" in result) revalidateEarningSurfaces();
  return result;
}
