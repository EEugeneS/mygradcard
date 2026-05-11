import { collection, DocumentData, DocumentSnapshot, getDocs, query, where } from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { PaymentRecord, PaymentStatus } from '@/types/payment';

const PAYMENTS_COLLECTION = 'payments';

function normalizePaymentStatus(rawStatus: unknown): PaymentStatus {
  if (
    rawStatus === 'pending' ||
    rawStatus === 'processing' ||
    rawStatus === 'succeeded' ||
    rawStatus === 'failed' ||
    rawStatus === 'canceled'
  ) {
    return rawStatus;
  }

  return 'pending';
}

function mapPayment(snapshot: DocumentSnapshot<DocumentData>): PaymentRecord {
  const data = snapshot.data() ?? {};

  return {
    id: snapshot.id,
    paymentIntentId: typeof data.paymentIntentId === 'string' ? data.paymentIntentId : snapshot.id,
    cardId: typeof data.cardId === 'string' ? data.cardId : '',
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    donorName: typeof data.donorName === 'string' ? data.donorName : 'Anonymous donor',
    amount: typeof data.amount === 'number' ? data.amount : 0,
    currency: typeof data.currency === 'string' ? data.currency : 'usd',
    status: normalizePaymentStatus(data.status),
    lastEventType: typeof data.lastEventType === 'string' ? data.lastEventType : null,
    stripeEventId: typeof data.stripeEventId === 'string' ? data.stripeEventId : null,
    failureMessage: typeof data.failureMessage === 'string' ? data.failureMessage : null,
    createdAt: typeof data.createdAt === 'string' ? data.createdAt : new Date(0).toISOString(),
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date(0).toISOString(),
    succeededAt: typeof data.succeededAt === 'string' ? data.succeededAt : null,
    failedAt: typeof data.failedAt === 'string' ? data.failedAt : null,
  };
}

export async function getPaymentsByOwnerId(ownerId: string): Promise<PaymentRecord[]> {
  const trimmedOwnerId = ownerId.trim();
  if (!trimmedOwnerId) {
    return [];
  }

  const snapshot = await getDocs(
    query(collection(db, PAYMENTS_COLLECTION), where('ownerId', '==', trimmedOwnerId))
  );

  const payments = snapshot.docs.map((docSnapshot) => mapPayment(docSnapshot));
  return payments.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
