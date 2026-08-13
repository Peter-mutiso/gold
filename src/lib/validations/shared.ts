import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { MONEY_DECIMAL_PLACES, ZERO_MONEY } from "@/lib/money";

// Decimal(24, 8) columns: cap well under the column's precision so a bad
// input can't overflow the database constraint.
const MAX_AMOUNT = new Prisma.Decimal("1000000000000");

/**
 * Parses a form value into an exact Prisma.Decimal, or null if it isn't a
 * well-formed number. Never routes through a JS `number` calculation —
 * `new Prisma.Decimal(x)` reads the string (or the number's own
 * `toString()`, which JS already produces as the shortest round-tripping
 * decimal) directly into decimal.js's base-10 representation. See money.ts
 * for the platform's full precision policy.
 */
function parseMoney(value: unknown): Prisma.Decimal | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const normalized = typeof value === "number" ? value : value.trim();
  if (normalized === "") return null;
  try {
    const decimal = new Prisma.Decimal(normalized);
    return decimal.isFinite() ? decimal : null;
  } catch {
    return null;
  }
}

// Accepts what a form/action boundary actually sends (a string from an
// <input>, or a number if a caller already parsed one) and always outputs
// a Prisma.Decimal — every consumer downstream of `.parse()` gets exact
// decimal arithmetic with no further conversion. z.input<typeof
// amountSchema> (used by the various "...Input" types across
// validations/*.ts) is string | number, so callers are unaffected.
export const amountSchema = z
  .union([z.string(), z.number()])
  .refine((val) => parseMoney(val) !== null, "Enter a valid amount.")
  .transform((val) => parseMoney(val)!)
  .refine((val) => val.greaterThan(ZERO_MONEY), "Amount must be greater than zero.")
  .refine((val) => val.lessThanOrEqualTo(MAX_AMOUNT), "Amount is too large.")
  .refine(
    (val) => val.decimalPlaces() <= MONEY_DECIMAL_PLACES,
    `Amount can have at most ${MONEY_DECIMAL_PLACES} decimal places.`,
  );

// Same parsing rules as amountSchema, minus the "must be greater than
// zero" requirement — for fields like a withdrawal fee that are legitimately
// zero, or a min/max bound that's meant to stay optional/unset.
export const nonNegativeAmountSchema = z
  .union([z.string(), z.number()])
  .refine((val) => parseMoney(val) !== null, "Enter a valid amount.")
  .transform((val) => parseMoney(val)!)
  .refine((val) => val.greaterThanOrEqualTo(ZERO_MONEY), "Amount can't be negative.")
  .refine((val) => val.lessThanOrEqualTo(MAX_AMOUNT), "Amount is too large.")
  .refine(
    (val) => val.decimalPlaces() <= MONEY_DECIMAL_PLACES,
    `Amount can have at most ${MONEY_DECIMAL_PLACES} decimal places.`,
  );

// The "admin left this blank" case for an optional bound (a network's
// min/max withdrawal, a package's fixed earning amount): empty string and
// undefined both mean "unset", represented as `null` — never as 0, which
// would mean something different (a real zero bound) than "no bound set".
export const optionalAmountSchema = z
  .union([nonNegativeAmountSchema, z.literal("")])
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : v));

export const currencySchema = z
  .string()
  .trim()
  .min(1, "Currency is required.")
  .max(12, "Currency code is too long.")
  .transform((v) => v.toUpperCase());

export const cuidSchema = z.string().min(1, "Required.");

// zod's plain .url() accepts any scheme the WHATWG URL parser considers
// well-formed, including "javascript:" and "data:" — inert wherever this
// app renders it today (only ever into an <img src>/<AvatarImage src>,
// never an <a href> or anything else that would navigate), but that's an
// assumption a future caller could break without realizing it. Requiring
// http(s) up front removes the assumption instead of relying on every
// future render site getting it right.
export const httpUrlSchema = z
  .string()
  .trim()
  .url("Enter a valid image URL.")
  .max(2000)
  .refine((v) => /^https?:\/\//i.test(v), "URL must start with http:// or https://.");
