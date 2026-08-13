import { z } from "zod";
import { nonNegativeAmountSchema, optionalAmountSchema } from "./shared";

export const currencySchemaInput = z.object({
  symbol: z
    .string()
    .trim()
    .min(1, "Symbol is required.")
    .max(12)
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(1, "Name is required.").max(100),
  isActive: z.coerce.boolean().optional(),
});

export type CurrencyInput = z.infer<typeof currencySchemaInput>;

export const networkSchemaInput = z
  .object({
    currencySymbol: z
      .string()
      .trim()
      .min(1, "Currency is required.")
      .max(12)
      .transform((v) => v.toUpperCase()),
    name: z
      .string()
      .trim()
      .min(1, "Network name is required.")
      .max(50)
      .transform((v) => v.toUpperCase()),
    minConfirmations: z.coerce.number().int().min(0).max(100).optional(),
    isActive: z.coerce.boolean().optional(),
    minWithdrawal: optionalAmountSchema,
    maxWithdrawal: optionalAmountSchema,
    withdrawalFee: nonNegativeAmountSchema.optional(),
  })
  .refine(
    (data) =>
      data.minWithdrawal == null || data.maxWithdrawal == null || data.maxWithdrawal.greaterThanOrEqualTo(data.minWithdrawal),
    { message: "Maximum withdrawal must be greater than or equal to the minimum.", path: ["maxWithdrawal"] },
  );

export type NetworkInput = z.input<typeof networkSchemaInput>;

export const platformSettingSchema = z.object({
  key: z.string().trim().min(1).max(100),
  value: z.unknown(),
  description: z.string().trim().max(300).optional().or(z.literal("")),
});
