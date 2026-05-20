import { getAdminDb } from '@/lib/firebase-admin';
import { clampLimit, toIsoString, toMs } from '@/lib/admin/data';

export type AdminUserRow = {
  uid: string;
  email: string;
  name: string;
  school: string;
  revenue: number;
  createdAt: string;
  updatedAt: string;
};

export async function listAdminUsers(params?: {
  query?: string;
  limit?: number;
}): Promise<AdminUserRow[]> {
  const db = getAdminDb();
  const keyword = (params?.query || '').trim().toLowerCase();
  const limit = clampLimit(params?.limit, 50, 300);

  const [usersSnapshot, paymentsSnapshot] = await Promise.all([
    db.collection('users').limit(300).get(),
    db.collection('payments').where('status', '==', 'succeeded').limit(5000).get(),
  ]);

  const revenueByUser = new Map<string, number>();
  for (const doc of paymentsSnapshot.docs) {
    const data = doc.data() as Record<string, unknown>;
    const ownerId = typeof data.ownerId === 'string' ? data.ownerId : '';
    const amount = typeof data.amount === 'number' ? data.amount : 0;

    if (!ownerId || !Number.isFinite(amount)) {
      continue;
    }

    revenueByUser.set(ownerId, (revenueByUser.get(ownerId) || 0) + amount);
  }

  const users = usersSnapshot.docs.map((doc) => {
    const data = doc.data() as Record<string, unknown>;
    const uid = typeof data.uid === 'string' ? data.uid : doc.id;
    return {
      uid,
      email: typeof data.email === 'string' ? data.email : '',
      name: typeof data.name === 'string' ? data.name : '',
      school: typeof data.school === 'string' ? data.school : '',
      revenue: revenueByUser.get(uid) || 0,
      createdAt: toIsoString(data.createdAt),
      updatedAt: toIsoString(data.updatedAt),
    };
  });

  const filtered = keyword
    ? users.filter((user) => {
        return (
          user.uid.toLowerCase().includes(keyword) ||
          user.email.toLowerCase().includes(keyword) ||
          user.name.toLowerCase().includes(keyword)
        );
      })
    : users;

  return filtered.sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt)).slice(0, limit);
}
