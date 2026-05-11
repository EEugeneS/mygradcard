export type PaymentStatus = 'pending' | 'processing' | 'succeeded' | 'failed' | 'canceled';

export interface PaymentRecord {
  id: string;
  paymentIntentId: string;
  cardId: string;
  ownerId: string;
  donorName: string;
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
