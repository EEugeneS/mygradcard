import { collection, doc, serverTimestamp, setDoc } from "firebase/firestore";
import type Stripe from "stripe";

import { db } from "@/lib/firebase";

export type PaymentStatus = "pending" | "processing" | "succeeded" | "failed" | "canceled";

export interface PaymentRecord {
  id: string;
  paymentIntentId: string;
  cardId: string;
  donorName: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  lastEventType: string | null;
  stripeEventId: string | null;
  failureMessage: string | null;
  createdAt: unknown;
  updatedAt: unknown;
  succeededAt: unknown | null;
  failedAt: unknown | null;
}

export interface PaymentEventRecord {
  id: string;
  type: string;
  paymentIntentId: string;
  cardId: string;
  donorName: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  message: string | null;
  createdAt: unknown;
}

const PAYMENTS_COLLECTION = "payments";
const PAYMENT_EVENTS_COLLECTION = "payment_events";

function getMetadataValue(value: string | undefined): string {
  return typeof value === "string" ? value : "";
}

function mapStatusFromIntent(intent: Stripe.PaymentIntent): PaymentStatus {
  switch (intent.status) {
    case "succeeded":
      return "succeeded";
    case "processing":
      return "processing";
    case "canceled":
      return "canceled";
    case "requires_action":
    case "requires_confirmation":
    case "requires_payment_method":
    default:
      return "pending";
  }
}

export async function createPendingPaymentRecord(intent: Stripe.PaymentIntent) {
  const cardId = getMetadataValue(intent.metadata.cardId);
  const donorName = getMetadataValue(intent.metadata.donorName);

  if (!cardId || !donorName) {
    throw new Error("Missing payment metadata.");
  }

  const paymentRef = doc(collection(db, PAYMENTS_COLLECTION), intent.id);

  await setDoc(paymentRef, {
    paymentIntentId: intent.id,
    cardId,
    donorName,
    amount: intent.amount / 100,
    currency: intent.currency,
    status: mapStatusFromIntent(intent),
    lastEventType: "payment_intent.created",
    stripeEventId: null,
    failureMessage: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    succeededAt: null,
    failedAt: null,
  });
}

export async function upsertPaymentRecordFromIntent(params: {
  intent: Stripe.PaymentIntent;
  eventId: string;
  eventType: string;
  failureMessage?: string | null;
}) {
  const cardId = getMetadataValue(params.intent.metadata.cardId);
  const donorName = getMetadataValue(params.intent.metadata.donorName);

  if (!cardId || !donorName) {
    throw new Error("Missing payment metadata.");
  }

  const paymentRef = doc(collection(db, PAYMENTS_COLLECTION), params.intent.id);

  await setDoc(
    paymentRef,
    {
      paymentIntentId: params.intent.id,
      cardId,
      donorName,
      amount: params.intent.amount_received / 100 || params.intent.amount / 100,
      currency: params.intent.currency,
      status: mapStatusFromIntent(params.intent),
      lastEventType: params.eventType,
      stripeEventId: params.eventId,
      failureMessage: params.failureMessage || null,
      updatedAt: serverTimestamp(),
      succeededAt: params.intent.status === "succeeded" ? serverTimestamp() : null,
      failedAt:
        params.intent.status === "canceled" || params.intent.status === "requires_payment_method"
          ? serverTimestamp()
          : null,
    },
    { merge: true }
  );
}

export async function createPaymentEventRecord(params: {
  eventId: string;
  type: string;
  intent: Stripe.PaymentIntent;
  status: PaymentStatus;
  message?: string | null;
}) {
  const cardId = getMetadataValue(params.intent.metadata.cardId);
  const donorName = getMetadataValue(params.intent.metadata.donorName);
  const eventRef = doc(collection(db, PAYMENT_EVENTS_COLLECTION), params.eventId);

  await setDoc(eventRef, {
    type: params.type,
    paymentIntentId: params.intent.id,
    cardId,
    donorName,
    amount: params.intent.amount_received / 100 || params.intent.amount / 100,
    currency: params.intent.currency,
    status: params.status,
    message: params.message || null,
    createdAt: serverTimestamp(),
  });
}

export async function markPaymentFailed(intent: Stripe.PaymentIntent, eventId: string, eventType: string) {
  await upsertPaymentRecordFromIntent({
    intent,
    eventId,
    eventType,
    failureMessage: intent.last_payment_error?.message || intent.cancellation_reason || null,
  });
}
