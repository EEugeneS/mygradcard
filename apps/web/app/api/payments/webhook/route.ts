import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

import {
  createPaymentEventRecord,
  hasProcessedPaymentEvent,
  markPaymentFailed,
  upsertPaymentRecordFromIntent,
  createPendingPaymentRecord,
} from "@/lib/payment";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

function getStripeClient() {
  if (!stripeSecretKey) {
    throw new Error("Missing STRIPE_SECRET_KEY.");
  }

  return new Stripe(stripeSecretKey);
}

export async function POST(request: NextRequest) {
  try {
    if (!stripeWebhookSecret) {
      return NextResponse.json({ error: "Missing STRIPE_WEBHOOK_SECRET." }, { status: 500 });
    }

    const stripe = getStripeClient();
    const signature = request.headers.get("stripe-signature");

    if (!signature) {
      return NextResponse.json({ error: "Missing Stripe signature." }, { status: 400 });
    }

    const rawBody = await request.text();
    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, stripeWebhookSecret);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Invalid Stripe webhook signature.";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    if (await hasProcessedPaymentEvent(event.id)) {
      return NextResponse.json({ received: true, duplicate: true });
    }

    if (event.type.startsWith("payment_intent.")) {
      const intent = event.data.object as Stripe.PaymentIntent;

      switch (event.type) {
        case "payment_intent.created":
          try {
            await createPendingPaymentRecord(intent);
            await createPaymentEventRecord({
              eventId: event.id,
              type: event.type,
              intent,
              status: intent.status as any,
              message: null,
            });
          } catch (err) {
            // swallow errors to avoid retry storms
          }
          break;
        case "payment_intent.succeeded":
          await upsertPaymentRecordFromIntent({ intent, eventId: event.id, eventType: event.type });
          await createPaymentEventRecord({ eventId: event.id, type: event.type, intent, status: intent.status as any, message: null });
          break;
        case "payment_intent.payment_failed":
        case "payment_intent.canceled":
          await markPaymentFailed(intent, event.id, event.type);
          await createPaymentEventRecord({
            eventId: event.id,
            type: event.type,
            intent,
            status: event.type === "payment_intent.canceled" ? "canceled" : "failed",
            message: intent.last_payment_error?.message || intent.cancellation_reason || "Payment failed.",
          });
          break;
        default:
          // upsert for other payment_intent events
          await upsertPaymentRecordFromIntent({ intent, eventId: event.id, eventType: event.type });
          await createPaymentEventRecord({ eventId: event.id, type: event.type, intent, status: intent.status as any, message: null });
          break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to process Stripe webhook.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
