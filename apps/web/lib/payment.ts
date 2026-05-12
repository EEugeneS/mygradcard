import type Stripe from "stripe";

import { writeFirestoreDocument } from "@/lib/firestore-server";
import { getAdminDb } from "@/lib/firebase-admin";

export type PaymentStatus = "pending" | "processing" | "succeeded" | "failed" | "canceled";

export interface PaymentRecord {
  id: string;
  paymentIntentId: string;
  cardId: string;
  ownerId: string;
  donorName: string;
  affiliateCode: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  lastEventType: string | null;
  stripeEventId: string | null;
  failureMessage: string | null;
  createdAt: string;
  updatedAt: string;
  succeededAt: string | null;
  failedAt: string | null;
}

export interface PaymentEventRecord {
  id: string;
  type: string;
  paymentIntentId: string;
  cardId: string;
  ownerId: string;
  donorName: string;
  affiliateCode: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  message: string | null;
  createdAt: string;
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
  const ownerId = getMetadataValue(intent.metadata.ownerId);
  const donorName = getMetadataValue(intent.metadata.donorName);
  const affiliateCode = getMetadataValue(intent.metadata.affiliateCode);

  if (!cardId || !donorName) {
    throw new Error("Missing payment metadata.");
  }

  const now = new Date().toISOString();

  await writeFirestoreDocument(PAYMENTS_COLLECTION, intent.id, {
    id: intent.id,
    paymentIntentId: intent.id,
    cardId,
    ownerId,
    donorName,
    affiliateCode,
    amount: intent.amount / 100,
    currency: intent.currency,
    status: mapStatusFromIntent(intent),
    lastEventType: "payment_intent.created",
    stripeEventId: null,
    failureMessage: null,
    createdAt: now,
    updatedAt: now,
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
  const ownerId = getMetadataValue(params.intent.metadata.ownerId);
  const donorName = getMetadataValue(params.intent.metadata.donorName);
  const affiliateCode = getMetadataValue(params.intent.metadata.affiliateCode);

  if (!cardId || !donorName) {
    throw new Error("Missing payment metadata.");
  }

  const now = new Date().toISOString();

  await writeFirestoreDocument(PAYMENTS_COLLECTION, params.intent.id, {
    id: params.intent.id,
    paymentIntentId: params.intent.id,
    cardId,
    ownerId,
    donorName,
    affiliateCode,
    amount: params.intent.amount_received / 100 || params.intent.amount / 100,
    currency: params.intent.currency,
    status: mapStatusFromIntent(params.intent),
    lastEventType: params.eventType,
    stripeEventId: params.eventId,
    failureMessage: params.failureMessage || null,
    updatedAt: now,
    succeededAt: params.intent.status === "succeeded" ? now : null,
    failedAt:
      params.intent.status === "canceled" || params.intent.status === "requires_payment_method"
        ? now
        : null,
  });
}

export async function createPaymentEventRecord(params: {
  eventId: string;
  type: string;
  intent: Stripe.PaymentIntent;
  status: PaymentStatus;
  message?: string | null;
}) {
  const cardId = getMetadataValue(params.intent.metadata.cardId);
  const ownerId = getMetadataValue(params.intent.metadata.ownerId);
  const donorName = getMetadataValue(params.intent.metadata.donorName);
  const affiliateCode = getMetadataValue(params.intent.metadata.affiliateCode);
  const now = new Date().toISOString();

  await writeFirestoreDocument(PAYMENT_EVENTS_COLLECTION, params.eventId, {
    id: params.eventId,
    type: params.type,
    paymentIntentId: params.intent.id,
    cardId,
    ownerId,
    donorName,
    affiliateCode,
    amount: params.intent.amount_received / 100 || params.intent.amount / 100,
    currency: params.intent.currency,
    status: params.status,
    message: params.message || null,
    createdAt: now,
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

export async function hasProcessedPaymentEvent(eventId: string): Promise<boolean> {
  const trimmedEventId = eventId.trim();
  if (!trimmedEventId) {
    return false;
  }

  const snapshot = await getAdminDb().collection(PAYMENT_EVENTS_COLLECTION).doc(trimmedEventId).get();
  return snapshot.exists;
}
