import { z } from "zod";
import { amountSchema, currencySchema, httpUrlSchema, optionalAmountSchema } from "./shared";

// Kept as string literals (not z.nativeEnum against the Prisma enum) so this
// validation module has no dependency on the generated client.
export const earningMethodSchema = z.enum(["NONE", "FIXED", "PERCENTAGE", "DURATION_BASED", "PRODUCTION_BASED"]);
export const earningScheduleSchema = z.enum(["DAILY", "WEEKLY", "MONTHLY", "END_OF_TERM"]);

// dailyReturnRate is a percentage (0–100), not a currency amount, but it's
// multiplied directly against a principal to compute an earning — same
// "never touch a JS number" rule applies. optionalAmountSchema already
// enforces >= 0 and <= 8 decimal places; only the upper bound of 100 is
// specific to a rate.
const optionalRateSchema = optionalAmountSchema.refine(
  (v) => v === null || v.lessThanOrEqualTo(100),
  "Rate can't exceed 100%.",
);

// Free-form placeholder terms (e.g. DURATION_BASED's demo totalTargetAmount)
// — validated only as "parses to a plain JSON object", not against a fixed
// shape, since the client hasn't approved what belongs here yet.
const configSchema = z
  .union([z.record(z.string(), z.unknown()), z.literal("")])
  .optional()
  .transform((v) => (v === "" || v === undefined ? {} : v));

export const packageSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(100),
    slug: z
      .string()
      .trim()
      .min(1, "Slug is required.")
      .max(100)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens only."),
    description: z.string().trim().max(2000).optional().or(z.literal("")),
    minAmount: amountSchema,
    maxAmount: amountSchema,
    durationDays: z.coerce.number().int().positive().max(3650),
    currency: currencySchema,
    earningMethod: earningMethodSchema.optional(),
    earningSchedule: earningScheduleSchema.optional(),
    fixedEarningAmount: optionalAmountSchema,
    dailyReturnRate: optionalRateSchema,
    config: configSchema,
    hashratePower: z.string().trim().max(50).optional().or(z.literal("")),
    imageUrl: httpUrlSchema.optional().or(z.literal("")),
    isActive: z.coerce.boolean().optional(),
    featured: z.coerce.boolean().optional(),
  })
  .refine((data) => data.maxAmount.greaterThanOrEqualTo(data.minAmount), {
    message: "Maximum amount must be greater than or equal to the minimum.",
    path: ["maxAmount"],
  });

export type PackageInput = z.input<typeof packageSchema>;
