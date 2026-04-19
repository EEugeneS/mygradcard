import { getAdminDb } from '@/lib/firebase-admin';
import { clampLimit, toIsoString, toMs } from '@/lib/admin/data';

export type AdminCardStatus = 'draft' | 'active' | 'paused' | 'archived';

export type AdminCardRow = {
  id: string;
  ownerUid: string;
  title: string;
  message: string;
  status: AdminCardStatus;
  shareSlug: string;
  shareCount: number;
  createdAt: string;
  updatedAt: string;
};

function normalizeCardStatus(value: unknown): AdminCardStatus {
  if (value === 'active' || value === 'paused' || value === 'archived') {
    return value;
  }

  return 'draft';
}

export async function listAdminCards(params?: {
  query?: string;
  status?: string;
  limit?: number;
}): Promise<AdminCardRow[]> {
  const db = getAdminDb();
  const keyword = (params?.query || '').trim().toLowerCase();
  const statusFilter = (params?.status || '').trim();
  const limit = clampLimit(params?.limit, 50, 300);

  const cardsQuery =
    statusFilter && statusFilter !== 'all'
      ? db.collection('cards').where('status', '==', statusFilter).limit(400)
      : db.collection('cards').limit(400);

  const snapshot = await cardsQuery.get();
  const cards = snapshot.docs.map((doc) => {
    const data = doc.data() as Record<string, unknown>;
    return {
      id: doc.id,
      ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : '',
      title: typeof data.title === 'string' ? data.title : '',
      message: typeof data.message === 'string' ? data.message : '',
      status: normalizeCardStatus(data.status),
      shareSlug: typeof data.shareSlug === 'string' ? data.shareSlug : '',
      shareCount: typeof data.shareCount === 'number' ? data.shareCount : 0,
      createdAt: toIsoString(data.createdAt),
      updatedAt: toIsoString(data.updatedAt),
    };
  });

  const filtered = keyword
    ? cards.filter((card) => {
        return (
          card.id.toLowerCase().includes(keyword) ||
          card.ownerUid.toLowerCase().includes(keyword) ||
          card.title.toLowerCase().includes(keyword) ||
          card.message.toLowerCase().includes(keyword) ||
          card.shareSlug.toLowerCase().includes(keyword)
        );
      })
    : cards;

  return filtered.sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt)).slice(0, limit);
}
