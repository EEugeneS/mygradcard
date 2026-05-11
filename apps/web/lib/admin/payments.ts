import { getAdminDb } from '@/lib/firebase-admin';
import { clampLimit, toMs } from '@/lib/admin/data';

export type AdminPaymentStatus = 'pending' | 'processing' | 'succeeded' | 'failed' | 'canceled';

export type AdminPaymentRow = {
  id: string;
  paymentIntentId: string;
  cardId: string;
  donorName: string;
  amount: number;
  currency: string;
  status: AdminPaymentStatus;
  createdAt: string;
  updatedAt: string;
};

function normalizePaymentStatus(value: unknown): AdminPaymentStatus {
  if (
    value === 'pending' ||
    value === 'processing' ||
    value === 'succeeded' ||
    value === 'failed' ||
    value === 'canceled'
  ) {
    return value;
  }

  return 'pending';
}

function inDateRange(iso: string, from?: string, to?: string): boolean {
  const ms = toMs(iso);
  if (!ms) return false;

  if (from) {
    const fromMs = toMs(`${from}T00:00:00.000Z`);
    if (fromMs && ms < fromMs) return false;
  }

  if (to) {
    const toMsValue = toMs(`${to}T23:59:59.999Z`);
    if (toMsValue && ms > toMsValue) return false;
  }

  return true;
}

export async function listAdminPayments(params?: {
  query?: string;
  status?: string;
  from?: string;
  to?: string;
  limit?: number;
}): Promise<AdminPaymentRow[]> {
  const db = getAdminDb();
  const keyword = (params?.query || '').trim().toLowerCase();
  const statusFilter = (params?.status || '').trim();
  const from = (params?.from || '').trim();
  const to = (params?.to || '').trim();
  const limit = clampLimit(params?.limit, 60, 400);

  const baseQuery =
    statusFilter && statusFilter !== 'all'
      ? db.collection('payments').where('status', '==', statusFilter).limit(500)
      : db.collection('payments').limit(500);

  const snapshot = await baseQuery.get();
  const payments = snapshot.docs.map((doc) => {
    const data = doc.data() as Record<string, unknown>;
    return {
      id: doc.id,
      paymentIntentId: typeof data.paymentIntentId === 'string' ? data.paymentIntentId : doc.id,
      cardId: typeof data.cardId === 'string' ? data.cardId : '',
      donorName: typeof data.donorName === 'string' ? data.donorName : '',
      amount: typeof data.amount === 'number' ? data.amount : 0,
      currency: typeof data.currency === 'string' ? data.currency : 'usd',
      status: normalizePaymentStatus(data.status),
      createdAt: typeof data.createdAt === 'string' ? data.createdAt : '',
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : '',
    };
  });

  const filtered = payments.filter((payment) => {
    const matchesQuery =
      keyword.length === 0 ||
      payment.id.toLowerCase().includes(keyword) ||
      payment.paymentIntentId.toLowerCase().includes(keyword) ||
      payment.cardId.toLowerCase().includes(keyword) ||
      payment.donorName.toLowerCase().includes(keyword);

    if (!matchesQuery) {
      return false;
    }

    if (from || to) {
      return inDateRange(payment.createdAt, from, to);
    }

    return true;
  });

  return filtered.sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt)).slice(0, limit);
}
