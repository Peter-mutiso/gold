import { z } from "zod";
import { amountSchema, currencySchema } from "./shared";

const networkSchema = z
  .string()
  .trim()
  .min(1, "Network is required.")
  .max(50)
  .transform((v) => v.toUpperCase());

export const createWithdrawalSchema = z.object({
  currency: currencySchema,
  network: networkSchema,
  destinationAddress: z.string().trim().min(1, "Destination is required.").max(300),
  amount: amountSchema,
});

export type CreateWithdrawalInput = z.input<typeof createWithdrawalSchema>;

export const reviewWithdrawalSchema = z.object({
  withdrawalId: z.string().min(1),
  adminNote: z.string().trim().max(500).optional().or(z.literal("")),
});

export type ReviewWithdrawalInput = z.infer<typeof reviewWithdrawalSchema>;

export const completeWithdrawalSchema = z.object({
  withdrawalId: z.string().min(1),
  txHash: z.string().trim().max(200).optional().or(z.literal("")),
  adminNote: z.string().trim().max(500).optional().or(z.literal("")),
});

export type CompleteWithdrawalInput = z.infer<typeof completeWithdrawalSchema>;
