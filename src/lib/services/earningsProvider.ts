import "server-only";
import { Prisma, type EarningMethod, type EarningSchedule } from "@/generated/prisma/client";
import { ZERO_MONEY, quantize } from "@/lib/money";

/**
 * Abstraction over whatever real earning/mining-production formula the
 * client eventually approves. runEarningsForInvestment (earningService.ts)
 * is written against this interface only — swapping the `earningsProvider`
 * implementation below is the entire integration surface; no UI or
 * orchestration code (duplicate prevention, expiration checks, wallet
 * crediting, audit logging) should need to change.
 *
 * The current implementation, DemoEarningsProvider, computes numbers only
 * from values an admin explicitly typed into a package's demo config
 * (fixedEarningAmount, dailyReturnRate, config.totalTargetAmount) — it
 * never invents a rate. For PRODUCTION_BASED, where a real number would
 * require an actual mining-telemetry feed this MVP doesn't have, it
 * deliberately returns 0 rather than fabricate one — the same policy
 * cryptoService.ts follows for unverified transactions.
 *
 * Every amount here is a Prisma.Decimal, never a JS `number` — see
 * money.ts for the platform's precision/rounding policy. PERCENTAGE and
 * DURATION_BASED are the only two calculations in the whole app that
 * multiply or divide a money value, so they're the only two that call
 * `quantize()` — once, on the final result, never on an intermediate.
 */
export interface EarningsProvider {
  calculate(input: EarningsCalculationInput): Promise<EarningsCalculationResult>;
}

export type EarningsCalculationInput = {
  investment: {
    id: string;
    amount: Prisma.Decimal; // principal
    currency: string;
    startDate: Date;
    endDate: Date | null;
  };
  package: {
    id: string;
    earningMethod: EarningMethod;
    earningSchedule: EarningSchedule;
    fixedEarningAmount: Prisma.Decimal | null;
    dailyReturnRate: Prisma.Decimal | null; // percentage points, e.g. 1.5 means 1.5%
    durationDays: number;
    config: Record<string, unknown>;
  };
  /** The schedule period this calculation covers, already clamped to the investment's active window. */
  period: { start: Date; end: Date };
  /** Injectable "now" — lets admin test runs and any future scheduler backdate/forward-date deterministically. */
  asOf: Date;
};

export type EarningsCalculationResult = {
  /** >= 0. Zero means "nothing to credit this cycle" — not an error. */
  amount: Prisma.Decimal;
  method: EarningMethod;
  /** True while no client-approved production provider is wired in — currently always true. */
  isDemo: boolean;
  /** Human-readable justification, always stored alongside the amount so no number appears unexplained. */
  explanation: string;
};

const NO_METHOD_CONFIGURED =
  "No earning method is configured for this package yet — an admin must opt it into FIXED, PERCENTAGE, DURATION_BASED, or PRODUCTION_BASED before the engine will credit anything.";

const NO_PRODUCTION_FEED =
  "PRODUCTION_BASED calculation requires a real mining-telemetry feed, which is not connected in this MVP. No amount is fabricated — this will start producing figures once a real provider is wired in.";

class DemoEarningsProvider implements EarningsProvider {
  async calculate(input: EarningsCalculationInput): Promise<EarningsCalculationResult> {
    const { package: pkg } = input;

    switch (pkg.earningMethod) {
      case "FIXED":
        return this.calculateFixed(input);
      case "PERCENTAGE":
        return this.calculatePercentage(input);
      case "DURATION_BASED":
        return this.calculateDurationBased(input);
      case "PRODUCTION_BASED":
        return {
          amount: ZERO_MONEY,
          method: "PRODUCTION_BASED",
          isDemo: true,
          explanation: NO_PRODUCTION_FEED,
        };
      case "NONE":
      default:
        return {
          amount: ZERO_MONEY,
          method: pkg.earningMethod,
          isDemo: true,
          explanation: NO_METHOD_CONFIGURED,
        };
    }
  }

  private calculateFixed({ package: pkg }: EarningsCalculationInput): EarningsCalculationResult {
    // A flat admin-set amount, already at (or under) DB precision — a
    // straight passthrough, never a multiplication/division, so no
    // quantize() call is needed here.
    const amount = pkg.fixedEarningAmount ?? ZERO_MONEY;
    return {
      amount,
      method: "FIXED",
      isDemo: true,
      explanation:
        amount.greaterThan(ZERO_MONEY)
          ? `Demo fixed amount of ${amount.toString()} credited for this cycle — an admin-set placeholder, not a guaranteed return.`
          : "FIXED method selected but no fixedEarningAmount is set on the package — nothing to credit.",
    };
  }

  private calculatePercentage({ investment, package: pkg }: EarningsCalculationInput): EarningsCalculationResult {
    const rate = pkg.dailyReturnRate ?? ZERO_MONEY;
    // principal * (rate / 100) — a multiplication and a division, so this
    // is one of the two calculations in the app that quantizes its result.
    const amount = quantize(investment.amount.times(rate).dividedBy(100));
    return {
      amount,
      method: "PERCENTAGE",
      isDemo: true,
      explanation:
        rate.greaterThan(ZERO_MONEY)
          ? `Demo calculation: ${rate.toString()}% of the ${investment.amount.toString()} ${investment.currency} principal for this cycle — an admin-set placeholder rate, not a guaranteed return.`
          : "PERCENTAGE method selected but no dailyReturnRate is set on the package — nothing to credit.",
    };
  }

  /**
   * Spreads a single demo total (package.config.totalTargetAmount) evenly
   * across the package's full duration, crediting this period's share.
   * Distinct from PERCENTAGE: the admin sets one end-to-end demo payout
   * figure instead of a per-cycle rate.
   */
  private calculateDurationBased({ investment, package: pkg, period }: EarningsCalculationInput): EarningsCalculationResult {
    const totalTargetAmount = readPositiveDecimal(pkg.config.totalTargetAmount);
    if (totalTargetAmount === null || pkg.durationDays <= 0) {
      return {
        amount: ZERO_MONEY,
        method: "DURATION_BASED",
        isDemo: true,
        explanation:
          "DURATION_BASED method selected but package.config.totalTargetAmount is not set — nothing to credit.",
      };
    }

    // Elapsed-time ratio. Millisecond counts are plain JS numbers (never
    // money, always safe integers for any realistic date range), but the
    // *ratio* directly scales a money amount below, so it's computed in
    // Decimal division rather than float division — 1/3 as a JS float is
    // already only an approximation of 1/3 by the time it would reach
    // `.times()`; computing it as a Decimal division instead keeps that
    // approximation out of the money calculation entirely.
    const totalDurationMs = pkg.durationDays * 24 * 60 * 60 * 1000;
    const periodMs = Math.max(0, period.end.getTime() - period.start.getTime());
    const share = totalDurationMs > 0 ? new Prisma.Decimal(periodMs).dividedBy(totalDurationMs) : ZERO_MONEY;
    const amount = quantize(totalTargetAmount.times(share));

    return {
      amount,
      method: "DURATION_BASED",
      isDemo: true,
      explanation: `Demo calculation: this period is ${share.times(100).toDecimalPlaces(2).toString()}% of the package's ${pkg.durationDays}-day term, pro-rated from an admin-set demo total of ${totalTargetAmount.toString()} ${investment.currency} — not a guaranteed return.`,
    };
  }
}

/** Safely reads a positive Decimal out of arbitrary package.config JSON (admin-typed, never trusted to already be a number). Returns null for anything absent, non-finite, or <= 0. */
function readPositiveDecimal(value: unknown): Prisma.Decimal | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  let decimal: Prisma.Decimal;
  try {
    decimal = new Prisma.Decimal(value);
  } catch {
    return null;
  }
  return decimal.isFinite() && decimal.greaterThan(ZERO_MONEY) ? decimal : null;
}

export const earningsProvider: EarningsProvider = new DemoEarningsProvider();
