import { getAdminDb } from '@/lib/firebase-admin';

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
  referredUsersCount: number;
  activatedUsersCount: number;
  totalRaisedUsd: number;
  referredUsers: AdminReferredUserRow[];
};

type UserSnapshot = {
  uid: string;
  email: string;
  name: string;
  referralCode: string;
  referredByAffiliateCode: string;
  createdAt: string;
};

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

export async function listAffiliateReportRows(params?: { limit?: number }): Promise<AdminAffiliateRow[]> {
  const db = getAdminDb();
  const limit = Math.max(1, Math.min(200, Math.floor(params?.limit || 100)));

  const [usersSnapshot, paymentsSnapshot] = await Promise.all([
    db.collection('users').limit(2000).get(),
    db.collection('payments').where('status', '==', 'succeeded').limit(5000).get(),
  ]);

  const users = usersSnapshot.docs.map((doc) => {
    const data = doc.data() as Record<string, unknown>;
    const uid = readString(data, 'uid') || doc.id;
    return {
      uid,
      email: readString(data, 'email'),
      name: readString(data, 'name'),
      referralCode: readString(data, 'referralCode') || uid,
      referredByAffiliateCode: readString(data, 'referredByAffiliateCode'),
      createdAt: toIso(data.createdAt),
    };
  });

  const usersByReferralCode = new Map<string, UserSnapshot>();
  for (const user of users) {
    usersByReferralCode.set(user.referralCode, user);
  }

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
  for (const referredUser of users) {
    if (!referredUser.referredByAffiliateCode) {
      continue;
    }

    const affiliate = usersByReferralCode.get(referredUser.referredByAffiliateCode);
    const row =
      aggregate.get(referredUser.referredByAffiliateCode) || {
        affiliateCode: referredUser.referredByAffiliateCode,
        affiliateUid: affiliate?.uid || '',
        affiliateName: affiliate?.name || 'Unknown affiliate',
        affiliateEmail: affiliate?.email || '',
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
