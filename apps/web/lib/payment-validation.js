export const MIN_DONATION_CENTS = 100;
export const MAX_DONATION_CENTS = 500000;

export function parseDonationAmountCents(value) {
  const raw = typeof value === "number" ? String(value) : typeof value === "string" ? value.trim() : "";
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    return null;
  }

  const [dollars, cents = ""] = raw.split(".");
  return Number(dollars) * 100 + Number(cents.padEnd(2, "0"));
}

export function validateDonationAmountCents(value) {
  const amountCents = parseDonationAmountCents(value);
  if (amountCents === null) {
    return {
      ok: false,
      error: "amount must be a valid USD amount with up to 2 decimals.",
      amountCents: null,
    };
  }

  if (amountCents < MIN_DONATION_CENTS || amountCents > MAX_DONATION_CENTS) {
    return {
      ok: false,
      error: "amount must be between $1.00 and $5,000.00.",
      amountCents,
    };
  }

  return { ok: true, error: null, amountCents };
}
