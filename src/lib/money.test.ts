import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { Prisma } from "@/generated/prisma/client";
import { toMoney, quantize, isPositive, isZeroOrNegative, ZERO_MONEY, MONEY_DECIMAL_PLACES } from "@/lib/money";

describe("money.ts — the platform's decimal precision policy", () => {
  test("classic float trap: 0.1 + 0.2 is exact in Decimal (would be 0.30000000000000004 as a JS number)", () => {
    const a = toMoney("0.1");
    const b = toMoney("0.2");
    assert.equal(a.plus(b).toString(), "0.3");
    // Prove the trap is real, so the fix is demonstrably necessary.
    assert.notEqual(0.1 + 0.2, 0.3);
  });

  test("another classic float trap: 1.1 * 3 is exact in Decimal (would be 3.3000000000000003 as a JS number)", () => {
    const result = toMoney("1.1").times(3);
    assert.equal(result.toString(), "3.3");
    assert.notEqual(1.1 * 3, 3.3);
  });

  test("toMoney parses strings and numbers to the same value", () => {
    assert.equal(toMoney("100.5").toString(), toMoney(100.5).toString());
  });

  test("toMoney passes an existing Decimal through unchanged (no re-parse)", () => {
    const original = new Prisma.Decimal("42.00000001");
    assert.equal(toMoney(original), original);
  });

  test("quantize rounds DOWN (truncates), never up — the platform's one rounding rule", () => {
    // 8 decimal places is the DB precision; a 9th digit of 9 would round
    // UP under ROUND_HALF_UP but must be truncated under this policy.
    const value = new Prisma.Decimal("1.123456789");
    assert.equal(quantize(value).toString(), "1.12345678");
  });

  test("quantize never invents value for an exact multiple of 8dp", () => {
    const value = new Prisma.Decimal("5.00000000");
    assert.equal(quantize(value).toFixed(MONEY_DECIMAL_PLACES), "5.00000000");
  });

  test("quantize truncates a negative-direction-adjacent value down toward zero, not away from it", () => {
    // decimal.js ROUND_DOWN truncates toward zero regardless of sign —
    // confirms this isn't accidentally floor() for negatives (not that a
    // negative money value should ever reach here, but the primitive
    // itself should behave predictably either way).
    const value = new Prisma.Decimal("-1.999999995");
    assert.equal(quantize(value).toString(), "-1.99999999");
  });

  test("isPositive / isZeroOrNegative agree at the boundary", () => {
    assert.equal(isPositive(ZERO_MONEY), false);
    assert.equal(isZeroOrNegative(ZERO_MONEY), true);
    assert.equal(isPositive(toMoney("0.00000001")), true);
    assert.equal(isZeroOrNegative(toMoney("0.00000001")), false);
    assert.equal(isZeroOrNegative(toMoney("-0.00000001")), true);
  });

  test("addition/subtraction of already-quantized values never needs rounding — exact at the DB's full 8dp precision", () => {
    const amount = toMoney("1234567.87654321");
    const fee = toMoney("0.00000001");
    // decimal.js's toString() doesn't zero-pad — 1234567.8765432 and
    // 1234567.87654320 are the same exact value; comparing via another
    // Decimal (rather than a hardcoded string) is what actually matters.
    assert.equal(amount.minus(fee).toString(), "1234567.8765432");
    assert.ok(amount.minus(fee).equals("1234567.87654320"));
  });

  test("large values within the DB's Decimal(24,8) range stay exact", () => {
    const big = toMoney("999999999999.99999999"); // 12 integer digits + 8 fractional = 20, within 24
    assert.equal(big.toString(), "999999999999.99999999");
  });
});
