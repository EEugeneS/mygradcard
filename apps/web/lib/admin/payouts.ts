import { randomUUID } from 'crypto';

import { getAdminDb, getAdminStorageBucket } from '@/lib/firebase-admin';
import { toIsoString, toMs } from '@/lib/admin/data';

const PAYOUT_PROFILES_COLLECTION = 'payoutProfiles';
const PAYOUT_RECORDS_COLLECTION = 'payoutRecords';

export type AdminPayoutProfile = {
  uid: string;
  name: string;
  routingNumber: string;
  accountNumber: string;
  updatedAt: string;
};

export type AdminPayoutRecord = {
  id: string;
  ownerId: string;
  cardId: string;
  amount: number;
  currency: string;
  method: string;
  referenceId: string;
  receiptUrl: string;
  receiptPath: string;
  notes: string;
  status: 'paid';
  createdAt: string;
  createdByAdminUid: string;
  createdByAdminEmail: string;
};

export type AdminPayoutHistoryRow = AdminPayoutRecord & {
  userName: string;
  userEmail: string;
  cardTitle: string;
};

export type AdminPayoutRow = {
  ownerId: string;
  userName: string;
  userEmail: string;
  cardId: string;
  cardTitle: string;
  totalRaised: number;
  ownerShare: number;
  alreadyPaid: number;
  pendingPayout: number;
  payoutProfile: AdminPayoutProfile | null;
  payoutRecords: AdminPayoutRecord[];
};

export type AdminPayoutReport = {
  rows: AdminPayoutRow[];
  history: AdminPayoutHistoryRow[];
  totalPending: number;
  usersReady: number;
  missingPayoutDetails: number;
};

function readString(data: Record<string, unknown>, key: string): string {
  return typeof data[key] === 'string' ? (data[key] as string).trim() : '';
}

function readNumber(data: Record<string, unknown>, key: string): number {
  return typeof data[key] === 'number' && Number.isFinite(data[key]) ? (data[key] as number) : 0;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function mapPayoutProfile(uid: string, data: Record<string, unknown>): AdminPayoutProfile {
  return {
    uid,
    name: readString(data, 'name'),
    routingNumber: readString(data, 'routingNumber'),
    accountNumber: readString(data, 'accountNumber'),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapPayoutRecord(id: string, data: Record<string, unknown>): AdminPayoutRecord {
  return {
    id,
    ownerId: readString(data, 'ownerId'),
    cardId: readString(data, 'cardId'),
    amount: readNumber(data, 'amount'),
    currency: readString(data, 'currency') || 'usd',
    method: readString(data, 'method'),
    referenceId: readString(data, 'referenceId'),
    receiptUrl: readString(data, 'receiptUrl'),
    receiptPath: readString(data, 'receiptPath'),
    notes: readString(data, 'notes'),
    status: 'paid',
    createdAt: toIsoString(data.createdAt),
    createdByAdminUid: readString(data, 'createdByAdminUid'),
    createdByAdminEmail: readString(data, 'createdByAdminEmail'),
  };
}

function hasPayoutProfile(profile: AdminPayoutProfile | null): boolean {
  return !!profile?.name && !!profile.routingNumber && !!profile.accountNumber;
}

export async function getAdminPayoutReport(): Promise<AdminPayoutReport> {
  const db = getAdminDb();
  const [usersSnap, cardsSnap, paymentsSnap, profilesSnap, recordsSnap] = await Promise.all([
    db.collection('users').limit(2000).get(),
    db.collection('cards').limit(2000).get(),
    db.collection('payments').where('status', '==', 'succeeded').limit(5000).get(),
    db.collection(PAYOUT_PROFILES_COLLECTION).limit(2000).get(),
    db.collection(PAYOUT_RECORDS_COLLECTION).limit(5000).get(),
  ]);

  const usersById = new Map<string, { name: string; email: string }>();
  for (const doc of usersSnap.docs) {
    const data = doc.data() as Record<string, unknown>;
    const uid = readString(data, 'uid') || doc.id;
    usersById.set(uid, {
      name: readString(data, 'name') || 'Unnamed user',
      email: readString(data, 'email'),
    });
  }

  const cardsByOwner = new Map<string, { id: string; title: string; updatedAt: string }>();
  for (const doc of cardsSnap.docs) {
    const data = doc.data() as Record<string, unknown>;
    const ownerUid = readString(data, 'ownerUid');
    if (!ownerUid) continue;
    const current = cardsByOwner.get(ownerUid);
    const next = {
      id: doc.id,
      title: readString(data, 'title') || 'Untitled card',
      updatedAt: toIsoString(data.updatedAt),
    };
    if (!current || toMs(next.updatedAt) > toMs(current.updatedAt)) {
      cardsByOwner.set(ownerUid, next);
    }
  }

  const raisedByOwner = new Map<string, number>();
  for (const doc of paymentsSnap.docs) {
    const data = doc.data() as Record<string, unknown>;
    const ownerId = readString(data, 'ownerId');
    const amount = readNumber(data, 'amount');
    if (ownerId && amount > 0) {
      raisedByOwner.set(ownerId, roundMoney((raisedByOwner.get(ownerId) || 0) + amount));
    }
  }

  const profilesByOwner = new Map<string, AdminPayoutProfile>();
  for (const doc of profilesSnap.docs) {
    profilesByOwner.set(doc.id, mapPayoutProfile(doc.id, doc.data() as Record<string, unknown>));
  }

  const recordsByOwner = new Map<string, AdminPayoutRecord[]>();
  for (const doc of recordsSnap.docs) {
    const record = mapPayoutRecord(doc.id, doc.data() as Record<string, unknown>);
    if (!record.ownerId) continue;
    const list = recordsByOwner.get(record.ownerId) || [];
    list.push(record);
    recordsByOwner.set(record.ownerId, list);
  }

  const rows: AdminPayoutRow[] = [];
  for (const [ownerId, totalRaised] of raisedByOwner.entries()) {
    const payoutRecords = (recordsByOwner.get(ownerId) || []).sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
    const alreadyPaid = roundMoney(payoutRecords.reduce((sum, record) => sum + record.amount, 0));
    const ownerShare = roundMoney(totalRaised);
    const pendingPayout = roundMoney(Math.max(ownerShare - alreadyPaid, 0));
    if (pendingPayout <= 0) continue;

    const user = usersById.get(ownerId);
    const card = cardsByOwner.get(ownerId);
    rows.push({
      ownerId,
      userName: user?.name || 'Unknown user',
      userEmail: user?.email || '',
      cardId: card?.id || '',
      cardTitle: card?.title || 'Untitled card',
      totalRaised,
      ownerShare,
      alreadyPaid,
      pendingPayout,
      payoutProfile: profilesByOwner.get(ownerId) || null,
      payoutRecords,
    });
  }

  rows.sort((a, b) => b.pendingPayout - a.pendingPayout);
  const history: AdminPayoutHistoryRow[] = [];
  for (const records of recordsByOwner.values()) {
    for (const record of records) {
      const user = usersById.get(record.ownerId);
      const card = cardsByOwner.get(record.ownerId);
      history.push({
        ...record,
        userName: user?.name || 'Unknown user',
        userEmail: user?.email || '',
        cardTitle: card?.title || 'Untitled card',
      });
    }
  }

  return {
    rows,
    history: history.sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt)),
    totalPending: roundMoney(rows.reduce((sum, row) => sum + row.pendingPayout, 0)),
    usersReady: rows.filter((row) => hasPayoutProfile(row.payoutProfile)).length,
    missingPayoutDetails: rows.filter((row) => !hasPayoutProfile(row.payoutProfile)).length,
  };
}

export async function createManualPayoutRecord(params: {
  ownerId: string;
  cardId: string;
  amount: number;
  method: string;
  referenceId?: string;
  notes?: string;
  receipt?: File | null;
  adminUid: string;
  adminEmail: string;
}): Promise<AdminPayoutRecord> {
  const ownerId = params.ownerId.trim();
  const amount = roundMoney(params.amount);
  const method = params.method.trim();
  if (!ownerId) throw new Error('ownerId is required.');
  if (!method) throw new Error('method is required.');
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('amount must be greater than 0.');

  const db = getAdminDb();
  const payoutId = randomUUID();
  let receiptPath = '';
  let receiptUrl = '';

  if (!params.receipt || params.receipt.size <= 0) {
    throw new Error('receipt is required.');
  }

  if (params.receipt) {
    const contentType = params.receipt.type || 'application/octet-stream';
    if (!contentType.startsWith('image/')) {
      throw new Error('receipt must be an image.');
    }
    const extension = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
    receiptPath = `payout-receipts/${ownerId}/${payoutId}.${extension}`;
    const bytes = Buffer.from(await params.receipt.arrayBuffer());
    const file = getAdminStorageBucket().file(receiptPath);
    await file.save(bytes, {
      metadata: {
        contentType,
        cacheControl: 'private, max-age=0, no-store',
      },
    });
    const [signedUrl] = await file.getSignedUrl({
      action: 'read',
      expires: Date.now() + 1000 * 60 * 60 * 24 * 365,
    });
    receiptUrl = signedUrl;
  }

  const now = new Date().toISOString();
  const record: AdminPayoutRecord = {
    id: payoutId,
    ownerId,
    cardId: params.cardId.trim(),
    amount,
    currency: 'usd',
    method,
    referenceId: (params.referenceId || '').trim(),
    receiptUrl,
    receiptPath,
    notes: (params.notes || '').trim(),
    status: 'paid',
    createdAt: now,
    createdByAdminUid: params.adminUid,
    createdByAdminEmail: params.adminEmail,
  };

  await db.collection(PAYOUT_RECORDS_COLLECTION).doc(payoutId).set(record);
  return record;
}
