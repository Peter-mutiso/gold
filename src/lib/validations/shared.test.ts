import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { Prisma } from "@/generated/prisma/client";
import { amountSchema, nonNegativeAmountSchema, optionalAmountSchema } from "@/lib/validations/shared";

describe("amountSchema — the input boundary for every money field in the app", () => {
  test("parses a plain decimal string to an exact Decimal", () => {
    const result = amountSchema.parse("123.45");
    assert.ok(result instanceof Prisma.Decimal);
    assert.equal(result.toString(), "123.45");
  });

  test("parses a JS number the same way a string would produce", () => {
    assert.equal(amountSchema.parse(100).toString(), "100");
  });

  test("rejects zero — amountSchema is for amounts that must be positive", () => {
    assert.throws(() => amountSchema.parse("0"));
    assert.throws(() => amountSchema.parse(0));
  });

  test("rejects negative amounts", () => {
    assert.throws(() => amountSchema.parse("-5"));
  });

  test("rejects non-numeric garbage", () => {
    assert.throws(() => amountSchema.parse("not a number"));
    assert.throws(() => amountSchema.parse("12.34.56"));
    assert.throws(() => amountSchema.parse(""));
  });

  test("rejects NaN and Infinity", () => {
    assert.throws(() => amountSchema.parse(NaN));
    assert.throws(() => amountSchema.parse(Infinity));
    assert.throws(() => amountSchema.parse("Infinity"));
  });

  test("rejects more than 8 decimal places — the DB's storage precision", () => {
    assert.throws(() => amountSchema.parse("1.123456789"));
  });

  test("accepts exactly 8 decimal places", () => {
    assert.equal(amountSchema.parse("1.12345678").toString(), "1.12345678");
  });

  test("rejects an amount over the platform ceiling", () => {
    assert.throws(() => amountSchema.parse("1000000000001"));
  });

  test("accepts an amount at the platform ceiling", () => {
    assert.equal(amountSchema.parse("1000000000000").toString(), "1000000000000");
  });

  test("preserves precision a JS number would silently mangle if it had gone through float math first", () => {
    // Not a case JS float parsing itself gets wrong (a single parse is
    // safe — see money.ts's docs) — this documents the boundary: the
    // schema's OUTPUT is a Decimal specifically so nothing downstream
    // ever re-enters float space to begin with.
    const result = amountSchema.parse("0.1");
    assert.equal(result.plus("0.2").toString(), "0.3");
  });
});

describe("nonNegativeAmountSchema — for fields like fees that may legitimately be zero", () => {
  test("accepts zero", () => {
    assert.equal(nonNegativeAmountSchema.parse("0").toString(), "0");
  });

  test("still rejects negative", () => {
    assert.throws(() => nonNegativeAmountSchema.parse("-0.00000001"));
  });
});

describe("optionalAmountSchema — for unset bounds (min/max withdrawal, fixed earning amount)", () => {
  test("empty string means unset (null)", () => {
    assert.equal(optionalAmountSchema.parse(""), null);
  });

  test("undefined means unset (null)", () => {
    assert.equal(optionalAmountSchema.parse(undefined), null);
  });

  test("a real value parses to a Decimal, not null", () => {
    const result = optionalAmountSchema.parse("50");
    assert.ok(result !== null);
    assert.equal(result.toString(), "50");
  });
});
