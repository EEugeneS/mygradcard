import { getAdminDb } from '@/lib/firebase-admin';

export type AdminOverviewMetrics = {
  usersCount: number;
  cardsCount: number;
  activeCardsCount: number;
  pausedCardsCount: number;
  archivedCardsCount: number;
  paymentsCount: number;
  succeededPaymentsCount: number;
  grossUsd: number;
};

export async function getAdminOverviewMetrics(): Promise<AdminOverviewMetrics> {
  const db = getAdminDb();

  const [usersSnap, cardsSnap, activeCardsSnap, pausedCardsSnap, archivedCardsSnap, paymentsSnap, succeededPaymentsSnap] =
    await Promise.all([
      db.collection('users').count().get(),
      db.collection('cards').count().get(),
      db.collection('cards').where('status', '==', 'active').count().get(),
      db.collection('cards').where('status', '==', 'paused').count().get(),
      db.collection('cards').where('status', '==', 'archived').count().get(),
      db.collection('payments').count().get(),
      db.collection('payments').where('status', '==', 'succeeded').get(),
    ]);

  const grossUsd = succeededPaymentsSnap.docs.reduce((sum, doc) => {
    const amount = doc.data()?.amount;
    return typeof amount === 'number' ? sum + amount : sum;
  }, 0);

  return {
    usersCount: usersSnap.data().count,
    cardsCount: cardsSnap.data().count,
    activeCardsCount: activeCardsSnap.data().count,
    pausedCardsCount: pausedCardsSnap.data().count,
    archivedCardsCount: archivedCardsSnap.data().count,
    paymentsCount: paymentsSnap.data().count,
    succeededPaymentsCount: succeededPaymentsSnap.size,
    grossUsd,
  };
}
