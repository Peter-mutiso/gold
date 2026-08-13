import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { Prisma } from "@/generated/prisma/client";
import { earningsProvider, type EarningsCalculationInput } from "@/lib/services/earningsProvider";

const D = (v: string) => new Prisma.Decimal(v);

function baseInput(overrides: Partial<EarningsCalculationInput> = {}): EarningsCalculationInput {
  const start = new Date("2026-01-01T00:00:00.000Z");
  const end = new Date("2026-01-11T00:00:00.000Z"); // 10-day term
  return {
    investment: {
      id: "inv_1",
      amount: D("100"),
      currency: "USDT",
      startDate: start,
      endDate: end,
    },
    package: {
      id: "pkg_1",
      earningMethod: "NONE",
      earningSchedule: "DAILY",
      fixedEarningAmount: null,
      dailyReturnRate: null,
      durationDays: 10,
      config: {},
    },
    period: { start, end: new Date("2026-01-02T00:00:00.000Z") }, // one day
    asOf: new Date("2026-01-01T12:00:00.000Z"),
    ...overrides,
  };
}

describe("earningsProvider — DemoEarningsProvider", () => {
  test("NONE: credits nothing and never claims a method is configured", async () => {
    const result = await earningsProvider.calculate(baseInput());
    assert.equal(result.amount.toString(), "0");
    assert.match(result.explanation, /No earning method is configured/);
  });

  test("FIXED: passes the admin-set amount straight through, no rounding", async () => {
    const input = baseInput({
      package: { ...baseInput().package, earningMethod: "FIXED", fixedEarningAmount: D("12.34567891") },
    });
    const result = await earningsProvider.calculate(input);
    assert.equal(result.amount.toString(), "12.34567891");
  });

  test("FIXED: with no fixedEarningAmount set, credits zero rather than throwing", async () => {
    const input = baseInput({ package: { ...baseInput().package, earningMethod: "FIXED" } });
    const result = await earningsProvider.calculate(input);
    assert.equal(result.amount.toString(), "0");
  });

  test("PERCENTAGE: exact result where naive float math would drift (37 * 1.1 / 100)", async () => {
    // In IEEE-754 float: 37 * 1.1 = 40.699999999999996, /100 = 0.40699999999999997.
    // The exact answer is 0.407. This is the concrete case the refactor exists for.
    const input = baseInput({
      investment: { ...baseInput().investment, amount: D("37") },
      package: { ...baseInput().package, earningMethod: "PERCENTAGE", dailyReturnRate: D("1.1") },
    });
    const result = await earningsProvider.calculate(input);
    assert.equal(result.amount.toString(), "0.407");

    // Prove the float version really would have drifted, so this test is
    // actually exercising the bug the refactor fixes.
    assert.notEqual((37 * 1.1) / 100, 0.407);
  });

  test("PERCENTAGE: quantizes a result with more than 8 decimal places, rounding DOWN — not half-up", async () => {
    // 100 * 0.123456785 / 100 = 0.123456785 exactly (9 fractional digits,
    // the 9th being a 5). ROUND_DOWN truncates it to 0.12345678.
    // ROUND_HALF_UP (decimal.js's own default, and most languages'
    // default) would instead round that trailing 5 up to 0.12345679 — if
    // this test ever sees that value, someone swapped in the wrong
    // rounding mode.
    const input = baseInput({
      investment: { ...baseInput().investment, amount: D("100") },
      package: { ...baseInput().package, earningMethod: "PERCENTAGE", dailyReturnRate: D("0.123456785") },
    });
    const result = await earningsProvider.calculate(input);
    assert.equal(result.amount.toString(), "0.12345678");
  });

  test("PERCENTAGE: zero rate credits zero without a division-by-something error", async () => {
    const input = baseInput({
      package: { ...baseInput().package, earningMethod: "PERCENTAGE", dailyReturnRate: D("0") },
    });
    const result = await earningsProvider.calculate(input);
    assert.equal(result.amount.toString(), "0");
  });

  test("DURATION_BASED: a full-term period returns exactly the total target amount", async () => {
    const start = new Date("2026-01-01T00:00:00.000Z");
    const end = new Date("2026-01-11T00:00:00.000Z");
    const input = baseInput({
      package: {
        ...baseInput().package,
        earningMethod: "DURATION_BASED",
        config: { totalTargetAmount: 100 },
      },
      period: { start, end }, // the whole 10-day term in one period
    });
    const result = await earningsProvider.calculate(input);
    assert.equal(result.amount.toString(), "100");
  });

  test("DURATION_BASED: an exactly-terminating fraction of the term (1/2) is exact", async () => {
    const start = new Date("2026-01-01T00:00:00.000Z");
    const half = new Date(start.getTime() + (10 * 24 * 60 * 60 * 1000) / 2);
    const input = baseInput({
      package: {
        ...baseInput().package,
        earningMethod: "DURATION_BASED",
        config: { totalTargetAmount: 300 },
      },
      period: { start, end: half },
    });
    const result = await earningsProvider.calculate(input);
    assert.equal(result.amount.toString(), "150");
  });

  test("DURATION_BASED: a non-terminating fraction of the term (1/3) truncates DOWN — never pays more than exactly earned", async () => {
    // 10-day term, a period that's exactly 1/3 of it. 1/3 has no exact
    // decimal representation, so 300 * (1/3) can never land on exactly
    // 100 once computed in finite-precision decimal arithmetic either —
    // the platform's policy (ROUND_DOWN, see money.ts) means the result
    // truncates to just under 100 rather than rounding up to it, which is
    // the deliberately conservative direction: the demo total this admin
    // set is a ceiling this calculation must never exceed, even by a
    // fraction of a cent.
    const start = new Date("2026-01-01T00:00:00.000Z");
    const oneThird = new Date(start.getTime() + (10 * 24 * 60 * 60 * 1000) / 3);
    const input = baseInput({
      package: {
        ...baseInput().package,
        earningMethod: "DURATION_BASED",
        config: { totalTargetAmount: 300 },
      },
      period: { start, end: oneThird },
    });
    const result = await earningsProvider.calculate(input);
    assert.equal(result.amount.toString(), "99.99999999");
    assert.ok(result.amount.lessThan("100"), "must never round up past the admin-set total");
  });

  test("DURATION_BASED: missing totalTargetAmount credits zero, doesn't throw", async () => {
    const input = baseInput({
      package: { ...baseInput().package, earningMethod: "DURATION_BASED", config: {} },
    });
    const result = await earningsProvider.calculate(input);
    assert.equal(result.amount.toString(), "0");
  });

  test("DURATION_BASED: a non-numeric totalTargetAmount is ignored, not coerced into something wrong", async () => {
    const input = baseInput({
      package: {
        ...baseInput().package,
        earningMethod: "DURATION_BASED",
        config: { totalTargetAmount: "not a number" },
      },
    });
    const result = await earningsProvider.calculate(input);
    assert.equal(result.amount.toString(), "0");
  });

  test("PRODUCTION_BASED: never fabricates a number — always zero with an honest explanation", async () => {
    const input = baseInput({ package: { ...baseInput().package, earningMethod: "PRODUCTION_BASED" } });
    const result = await earningsProvider.calculate(input);
    assert.equal(result.amount.toString(), "0");
    assert.match(result.explanation, /mining-telemetry feed/);
  });

  test("every result is marked isDemo — no method claims to be a real, client-approved figure", async () => {
    for (const method of ["NONE", "FIXED", "PERCENTAGE", "DURATION_BASED", "PRODUCTION_BASED"] as const) {
      const input = baseInput({ package: { ...baseInput().package, earningMethod: method } });
      const result = await earningsProvider.calculate(input);
      assert.equal(result.isDemo, true, `${method} should be marked isDemo`);
    }
  });
});
