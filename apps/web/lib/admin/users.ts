import { getAdminDb } from '@/lib/firebase-admin';
import { clampLimit, toIsoString, toMs } from '@/lib/admin/data';

export type AdminUserRow = {
  uid: string;
  email: string;
  name: string;
  school: string;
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

  const snapshot = await db.collection('users').limit(300).get();

  const users = snapshot.docs.map((doc) => {
    const data = doc.data() as Record<string, unknown>;
    return {
      uid: typeof data.uid === 'string' ? data.uid : doc.id,
      email: typeof data.email === 'string' ? data.email : '',
      name: typeof data.name === 'string' ? data.name : '',
      school: typeof data.school === 'string' ? data.school : '',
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
