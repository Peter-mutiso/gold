import "server-only";
import { Prisma } from "@/generated/prisma/client";

/**
 * The platform's single monetary precision policy. Every financial
 * calculation in the app — wallet balances, deposits, withdrawals, fees,
 * investments, earnings, package prices, transaction amounts — is written
 * against this module. Nothing else defines its own rounding or its own
 * amount type.
 *
 * Representation
 * --------------
 * A monetary value is a `Prisma.Decimal` (decimal.js, exact base-10
 * arithmetic) from the moment it's parsed out of user/admin input, through
 * every calculation, to the moment it's written to or read from the
 * database. A JS `number` never appears on that path — `number` loses
 * precision the instant two amounts are added, multiplied, or divided in
 * IEEE‑754 floating point (the canonical example: 0.1 + 0.2 !== 0.3), and
 * that error compounds silently across a ledger. `Prisma.Decimal` is used
 * rather than pulling in a second decimal library because it's already
 * decimal.js under the hood — DB reads come back as this exact same class
 * with no re-wrapping needed. `number` remains fine (and is used elsewhere
 * in this codebase) for anything that isn't money: durations in days,
 * millisecond timestamps, confirmation counts, percentages of a progress
 * bar, chart-axis ticks.
 *
 * Storage precision
 * ------------------
 * Every money column is `Decimal(24, 8)` — 8 fractional digits, i.e.
 * satoshi-level for BTC and comfortably precise for everything else this
 * platform supports. `MONEY_DECIMAL_PLACES` below is that 8, in one place.
 *
 * When rounding happens
 * ----------------------
 * Addition and subtraction of two values that are each already at or under
 * 8 decimal places can never produce more than 8 decimal places — so
 * crediting/debiting a wallet, or computing `netAmount = amount - fee`,
 * never rounds anything. Multiplication and division can (a rate times a
 * principal, a duration ratio) — those are the ONLY calculations in this
 * app that call `quantize()`, and they call it exactly once, on the final
 * result, immediately before that value is persisted or compared. No
 * intermediate value is ever rounded — see PERCENTAGE/DURATION_BASED in
 * earningsProvider.ts for the two real examples.
 *
 * Rounding mode
 * -------------
 * Always `ROUND_DOWN` (truncate toward zero). A platform that rounds in
 * its own favor by default never manufactures value it didn't exactly
 * compute; the alternative (round-half-up) lets fractional credits drift
 * upward in the user's favor across many earning cycles, cycle over cycle,
 * account over account. This is the one rounding rule for the whole app —
 * no calculation picks its own.
 */

export const MONEY_DECIMAL_PLACES = 8;
export const MONEY_ROUNDING = Prisma.Decimal.ROUND_DOWN;

/** Anything decimal.js' own constructor accepts: a Decimal, a numeric string, a number, or a {d,e,s} DecimalJsLike. */
export type MoneyInput = ConstructorParameters<typeof Prisma.Decimal>[0];

export const ZERO_MONEY = new Prisma.Decimal(0);

/**
 * Constructs a Decimal from any accepted input. Prefer passing a string or
 * an existing Decimal (form input, DB rows, already-validated amounts) —
 * a `number` argument is only as precise as whatever produced it, and if
 * that was prior float arithmetic the imprecision is already baked in by
 * the time it gets here. Throws (via decimal.js) on a malformed string;
 * callers that need a user-facing error instead of a throw should validate
 * with `amountSchema` (validations/shared.ts) first.
 */
export function toMoney(value: MoneyInput): Prisma.Decimal {
  return value instanceof Prisma.Decimal ? value : new Prisma.Decimal(value);
}

/**
 * Rounds to the platform's storage precision (8dp, ROUND_DOWN). Call this
 * on any value produced by multiplication or division before it's stored,
 * compared, or returned to a caller — addition/subtraction of already-
 * quantized Decimals never needs it, so don't call it reflexively on every
 * money value; that would just be rounding without a reason.
 */
export function quantize(value: Prisma.Decimal): Prisma.Decimal {
  return value.toDecimalPlaces(MONEY_DECIMAL_PLACES, MONEY_ROUNDING);
}

export function isPositive(value: Prisma.Decimal): boolean {
  return value.greaterThan(ZERO_MONEY);
}

export function isZeroOrNegative(value: Prisma.Decimal): boolean {
  return value.lessThanOrEqualTo(ZERO_MONEY);
}
