import { z } from "zod";
import { amountSchema, cuidSchema } from "./shared";

// Admin-triggered demo earning credit — see earningService. Not a real
// payout calculation; the client hasn't approved an earning formula yet.
export const creditEarningSchema = z.object({
  investmentId: cuidSchema,
  amount: amountSchema,
  note: z.string().trim().max(300).optional().or(z.literal("")),
});

export type CreditEarningInput = z.input<typeof creditEarningSchema>;
