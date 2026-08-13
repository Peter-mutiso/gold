"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/shared";
import { createInvestment } from "@/lib/services/investmentService";
import type { CreateInvestmentInput } from "@/lib/validations/investment";

export async function createInvestmentAction(input: CreateInvestmentInput) {
  const result = await runAction(() => createInvestment(input));
  if ("success" in result) {
    revalidatePath("/dashboard/my-mining");
    revalidatePath("/dashboard/mining-packages");
    revalidatePath("/dashboard/wallet");
    revalidatePath("/dashboard");
  }
  return result;
}
