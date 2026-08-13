import { z } from "zod";
import { amountSchema, cuidSchema } from "./shared";

export const createInvestmentSchema = z.object({
  packageId: cuidSchema,
  amount: amountSchema,
});

export type CreateInvestmentInput = z.input<typeof createInvestmentSchema>;
