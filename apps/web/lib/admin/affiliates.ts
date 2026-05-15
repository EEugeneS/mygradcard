import { randomBytes } from 'crypto';
import type { QueryDocumentSnapshot } from 'firebase-admin/firestore';

import { getAdminDb } from '@/lib/firebase-admin';

const DISTRIBUTORS_COLLECTION = 'distributors';

export type AdminReferredUserRow = {
  uid: string;
  name: string;
  email: string;
  raisedUsd: number;
  signedUpAt: string;
};

export type AdminAffiliateRow = {
  affiliateCode: string;
  affiliateUid: string;
  affiliateName: string;
  affiliateEmail: string;
  affiliateLink: string;
  referredUsersCount: number;
  activatedUsersCount: number;
  totalRaisedUsd: number;
  referredUsers: AdminReferredUserRow[];
};

export type AdminDistributor = {
  id: string;
  name: string;
  code: string;
  link: string;
  active: boolean;
  createdAt: string;
  createdByAdminUid: string;
  createdByAdminEmail: string;
};

type UserSnapshot = {
  uid: string;
  email: string;
  name: string;
  referredByAffiliateCode: string;
  createdAt: string;
};

function randomCodeSegment(): string {
  const bytes = randomBytes(6);
  return Array.from(bytes)
    .map((byte) => byte.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, 10);
}

function toIso(value: unknown): string {
  if (!value) {
    return '';
  }

  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? new Date(parsed).toISOString() : value;
  }

  if (typeof value === 'object' && value !== null) {
    const timestampLike = value as { toDate?: () => Date; seconds?: number };
    if (typeof timestampLike.toDate === 'function') {
      return timestampLike.toDate().toISOString();
    }

    if (typeof timestampLike.seconds === 'number') {
      return new Date(timestampLike.seconds * 1000).toISOString();
    }
  }

  return '';
}

function readString(data: Record<string, unknown>, key: string): string {
  return typeof data[key] === 'string' ? (data[key] as string).trim() : '';
}

function normalizeDistributorName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').slice(0, 80);
}

function buildDistributorLink(code: string, baseUrl?: string): string {
  const mobileWebUrl =
    process.env.MOBILE_WEB_URL ||
    process.env.NEXT_PUBLIC_MOBILE_WEB_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.NODE_ENV !== 'production' ? 'http://localhost:8081' : '');

  const configured =
    mobileWebUrl ||
    process.env.NEXT_PUBLIC_WEB_URL ||
    baseUrl ||
    'http://localhost:8081';
  const url = new URL(configured.replace(/\/+$/, ''));
  url.searchParams.set('ref', code);
  return url.toString();
}

async function createUniqueDistributorCode(): Promise<string> {
  const db = getAdminDb();

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = `dist_${randomCodeSegment()}`;
    const snapshot = await db.collection(DISTRIBUTORS_COLLECTION).doc(code).get();
    if (!snapshot.exists) {
      return code;
    }
  }

  throw new Error('Unable to generate a unique distributor code.');
}

function mapDistributor(doc: QueryDocumentSnapshot): AdminDistributor {
  const data = doc.data() as Record<string, unknown>;
  const code = readString(data, 'code') || doc.id;
  return {
    id: readString(data, 'id') || doc.id,
    name: readString(data, 'name') || 'Unnamed distributor',
    code,
    link: readString(data, 'link'),
    active: typeof data.active === 'boolean' ? data.active : true,
    createdAt: toIso(data.createdAt),
    createdByAdminUid: readString(data, 'createdByAdminUid'),
    createdByAdminEmail: readString(data, 'createdByAdminEmail'),
  };
}

export async function createDistributor(params: {
  name: string;
  adminUid: string;
  adminEmail: string;
  baseUrl?: string;
}): Promise<AdminDistributor> {
  const db = getAdminDb();
  const name = normalizeDistributorName(params.name);
  if (!name) {
    throw new Error('Distributor name is required.');
  }

  const code = await createUniqueDistributorCode();
  const link = buildDistributorLink(code, params.baseUrl);
  const now = new Date().toISOString();
  const distributor: AdminDistributor = {
    id: code,
    name,
    code,
    link,
    active: true,
    createdAt: now,
    createdByAdminUid: params.adminUid,
    createdByAdminEmail: params.adminEmail,
  };

  await db.collection(DISTRIBUTORS_COLLECTION).doc(code).set(distributor);
  return distributor;
}

export async function listAffiliateReportRows(params?: { limit?: number; baseUrl?: string }): Promise<AdminAffiliateRow[]> {
  const db = getAdminDb();
  const limit = Math.max(1, Math.min(200, Math.floor(params?.limit || 100)));

  const [distributorsSnapshot, usersSnapshot, paymentsSnapshot] = await Promise.all([
    db.collection(DISTRIBUTORS_COLLECTION).limit(500).get(),
    db.collection('users').limit(2000).get(),
    db.collection('payments').where('status', '==', 'succeeded').limit(5000).get(),
  ]);

  const distributors = distributorsSnapshot.docs.map(mapDistributor);
  const distributorsByCode = new Map<string, AdminDistributor>();
  for (const distributor of distributors) {
    distributorsByCode.set(distributor.code, {
      ...distributor,
      link: buildDistributorLink(distributor.code, params?.baseUrl),
    });
  }

  const users = usersSnapshot.docs.map((doc) => {
    const data = doc.data() as Record<string, unknown>;
    const uid = readString(data, 'uid') || doc.id;
    return {
      uid,
      email: readString(data, 'email'),
      name: readString(data, 'name'),
      referredByAffiliateCode: readString(data, 'referredByAffiliateCode'),
      createdAt: toIso(data.createdAt),
    };
  });

  const raisedByOwnerId = new Map<string, number>();
  for (const doc of paymentsSnapshot.docs) {
    const data = doc.data() as Record<string, unknown>;
    const ownerId = readString(data, 'ownerId');
    const amount = typeof data.amount === 'number' ? data.amount : 0;
    if (ownerId && amount > 0) {
      raisedByOwnerId.set(ownerId, (raisedByOwnerId.get(ownerId) || 0) + amount);
    }
  }

  const aggregate = new Map<string, AdminAffiliateRow>();
  for (const distributor of distributorsByCode.values()) {
    aggregate.set(distributor.code, {
      affiliateCode: distributor.code,
      affiliateUid: distributor.id,
      affiliateName: distributor.name,
      affiliateEmail: '',
      affiliateLink: distributor.link,
      referredUsersCount: 0,
      activatedUsersCount: 0,
      totalRaisedUsd: 0,
      referredUsers: [],
    });
  }

  for (const referredUser of users) {
    if (!referredUser.referredByAffiliateCode) {
      continue;
    }

    const distributor = distributorsByCode.get(referredUser.referredByAffiliateCode);
    const row =
      aggregate.get(referredUser.referredByAffiliateCode) || {
        affiliateCode: referredUser.referredByAffiliateCode,
        affiliateUid: distributor?.id || '',
        affiliateName: distributor?.name || 'Unknown distributor',
        affiliateEmail: '',
        affiliateLink: distributor?.link || buildDistributorLink(referredUser.referredByAffiliateCode, params?.baseUrl),
        referredUsersCount: 0,
        activatedUsersCount: 0,
        totalRaisedUsd: 0,
        referredUsers: [],
      };

    const raisedUsd = raisedByOwnerId.get(referredUser.uid) || 0;
    row.referredUsersCount += 1;
    row.activatedUsersCount += raisedUsd > 0 ? 1 : 0;
    row.totalRaisedUsd += raisedUsd;
    row.referredUsers.push({
      uid: referredUser.uid,
      name: referredUser.name || 'Unnamed user',
      email: referredUser.email,
      raisedUsd,
      signedUpAt: referredUser.createdAt,
    });

    aggregate.set(referredUser.referredByAffiliateCode, row);
  }

  return Array.from(aggregate.values())
    .map((row) => ({
      ...row,
      referredUsers: row.referredUsers.sort((a, b) => b.raisedUsd - a.raisedUsd),
    }))
    .sort((a, b) => {
      if (b.totalRaisedUsd !== a.totalRaisedUsd) {
        return b.totalRaisedUsd - a.totalRaisedUsd;
      }
      return b.referredUsersCount - a.referredUsersCount;
    })
    .slice(0, limit);
}
