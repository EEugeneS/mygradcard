import { getAdminDb } from '@/lib/firebase-admin';

export type AdminAffiliateRow = {
  affiliateCode: string;
  paymentsCount: number;
  succeededPaymentsCount: number;
  generatedUsd: number;
  uniqueCards: number;
};

export async function listAffiliateReportRows(params?: { limit?: number }): Promise<AdminAffiliateRow[]> {
  const db = getAdminDb();
  const limit = Math.max(1, Math.min(200, Math.floor(params?.limit || 100)));

  const snapshot = await db.collection('payments').limit(1000).get();
  const aggregate = new Map<string, AdminAffiliateRow & { cards: Set<string> }>();

  for (const doc of snapshot.docs) {
    const data = doc.data() as Record<string, unknown>;
    const affiliateCodeRaw = typeof data.affiliateCode === 'string' ? data.affiliateCode : '';
    const affiliateCode = affiliateCodeRaw.trim();
    if (!affiliateCode) continue;

    const row =
      aggregate.get(affiliateCode) || {
        affiliateCode,
        paymentsCount: 0,
        succeededPaymentsCount: 0,
        generatedUsd: 0,
        uniqueCards: 0,
        cards: new Set<string>(),
      };

    row.paymentsCount += 1;

    const status = typeof data.status === 'string' ? data.status : '';
    const amount = typeof data.amount === 'number' ? data.amount : 0;
    const cardId = typeof data.cardId === 'string' ? data.cardId : '';

    if (status === 'succeeded') {
      row.succeededPaymentsCount += 1;
      row.generatedUsd += amount;
    }

    if (cardId) {
      row.cards.add(cardId);
    }

    aggregate.set(affiliateCode, row);
  }

  return Array.from(aggregate.values())
    .map((row) => ({
      affiliateCode: row.affiliateCode,
      paymentsCount: row.paymentsCount,
      succeededPaymentsCount: row.succeededPaymentsCount,
      generatedUsd: row.generatedUsd,
      uniqueCards: row.cards.size,
    }))
    .sort((a, b) => b.generatedUsd - a.generatedUsd)
    .slice(0, limit);
}
