import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

import { getAdminDb } from "@/lib/firebase-admin";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const cardsCollection = "cards";

function getStripeClient() {
  if (!stripeSecretKey) {
    throw new Error("Missing STRIPE_SECRET_KEY.");
  }

  return new Stripe(stripeSecretKey);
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
    const amount = Number(body.amount);

    if (!cardId) {
      return NextResponse.json({ error: "cardId is required." }, { status: 400 });
    }

    if (!donorName) {
      return NextResponse.json({ error: "donorName is required." }, { status: 400 });
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "amount must be greater than 0." }, { status: 400 });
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
      amount: Math.round(amount * 100),
      currency: "usd",
      payment_method_types: ["card"],
      description: `Donation for card ${cardId}`,
      metadata: {
        cardId,
        ownerId,
        donorName,
        affiliateCode,
        amount: amount.toFixed(2),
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
