import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  parseDonationAmountCents,
  validateDonationAmountCents,
} from "../lib/payment-validation.js";

describe("payment validation", () => {
  it("parses valid USD amounts into cents", () => {
    assert.equal(parseDonationAmountCents("1"), 100);
    assert.equal(parseDonationAmountCents("1.5"), 150);
    assert.equal(parseDonationAmountCents("10.05"), 1005);
    assert.equal(parseDonationAmountCents(25), 2500);
  });

  it("rejects malformed amounts", () => {
    assert.equal(parseDonationAmountCents("1.234"), null);
    assert.equal(parseDonationAmountCents("-1"), null);
    assert.equal(parseDonationAmountCents("abc"), null);
    assert.equal(parseDonationAmountCents(""), null);
  });

  it("enforces the donation min and max", () => {
    assert.deepEqual(validateDonationAmountCents("0.99"), {
      ok: false,
      error: "amount must be between $1.00 and $5,000.00.",
      amountCents: 99,
    });
    assert.deepEqual(validateDonationAmountCents("5000.01"), {
      ok: false,
      error: "amount must be between $1.00 and $5,000.00.",
      amountCents: 500001,
    });
    assert.deepEqual(validateDonationAmountCents("100"), {
      ok: true,
      error: null,
      amountCents: 10000,
    });
  });
});
