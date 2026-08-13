import { z } from "zod";
import { amountSchema, currencySchema } from "./shared";

const networkSchema = z
  .string()
  .trim()
  .min(1, "Network is required.")
  .max(50)
  .transform((v) => v.toUpperCase());

export const getDepositAddressSchema = z.object({
  currency: currencySchema,
  network: networkSchema,
});

export type GetDepositAddressInput = z.infer<typeof getDepositAddressSchema>;

export const createDepositSchema = z.object({
  currency: currencySchema,
  network: networkSchema,
  amount: amountSchema,
  txHash: z.string().trim().max(200).optional().or(z.literal("")),
  proofReference: z.string().trim().max(300).optional().or(z.literal("")),
});

export type CreateDepositInput = z.input<typeof createDepositSchema>;

export const reviewDepositSchema = z.object({
  depositId: z.string().min(1),
  adminNote: z.string().trim().max(500).optional().or(z.literal("")),
});

export type ReviewDepositInput = z.infer<typeof reviewDepositSchema>;
