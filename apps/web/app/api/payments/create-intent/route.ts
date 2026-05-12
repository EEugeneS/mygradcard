import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

import { getAdminDb } from "@/lib/firebase-admin";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const cardsCollection = "cards";
const MIN_DONATION_CENTS = 100;
const MAX_DONATION_CENTS = 500000;

function getStripeClient() {
  if (!stripeSecretKey) {
    throw new Error("Missing STRIPE_SECRET_KEY.");
  }

  return new Stripe(stripeSecretKey);
}

function parseDonationAmountCents(value: number | string | undefined): number | null {
  const raw = typeof value === "number" ? String(value) : typeof value === "string" ? value.trim() : "";
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    return null;
  }

  const [dollars, cents = ""] = raw.split(".");
  return Number(dollars) * 100 + Number(cents.padEnd(2, "0"));
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      cardId?: string;
      donorName?: string;
      affiliateCode?: string;
      amount?: number | string;
    };

    const cardId = typeof body.cardId === "string" ? body.cardId.trim() : "";
    const donorName = typeof body.donorName === "string" ? body.donorName.trim() : "";
    const affiliateCodeRaw = typeof body.affiliateCode === "string" ? body.affiliateCode.trim() : "";
    const affiliateCode = affiliateCodeRaw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
    const amountCents = parseDonationAmountCents(body.amount);

    if (!cardId) {
      return NextResponse.json({ error: "cardId is required." }, { status: 400 });
    }

    if (!donorName) {
      return NextResponse.json({ error: "donorName is required." }, { status: 400 });
    }

    if (amountCents === null) {
      return NextResponse.json({ error: "amount must be a valid USD amount with up to 2 decimals." }, { status: 400 });
    }

    if (amountCents < MIN_DONATION_CENTS || amountCents > MAX_DONATION_CENTS) {
      return NextResponse.json({ error: "amount must be between $1.00 and $5,000.00." }, { status: 400 });
    }

    const db = getAdminDb();
    const cardSnapshot = await db.collection(cardsCollection).doc(cardId).get();
    if (!cardSnapshot.exists) {
      return NextResponse.json({ error: "Card not found." }, { status: 404 });
    }

    const cardData = cardSnapshot.data() as Record<string, unknown>;
    const ownerId = typeof cardData.ownerUid === "string" ? cardData.ownerUid.trim() : "";
    if (!ownerId) {
      return NextResponse.json({ error: "Card owner is missing." }, { status: 400 });
    }

    const stripe = getStripeClient();
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountCents,
      currency: "usd",
      payment_method_types: ["card"],
      description: `Donation for card ${cardId}`,
      metadata: {
        cardId,
        ownerId,
        donorName,
        affiliateCode,
        amount: (amountCents / 100).toFixed(2),
      },
    });

    if (!paymentIntent.client_secret) {
      return NextResponse.json({ error: "Unable to create payment intent." }, { status: 500 });
    }

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create payment intent.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
