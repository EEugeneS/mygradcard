import { getAdminOverviewMetrics } from '@/lib/admin/overview';

function formatUsd(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export default async function AdminOverviewPage() {
  const metrics = await getAdminOverviewMetrics();

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Phase 1</p>
        <h2 className="mt-2 text-2xl font-semibold text-stone-900">Platform overview</h2>
        <p className="mt-2 text-sm text-stone-600">
          Core admin metrics are live. Phase 2 will add searchable lists for users, cards, and payments.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-stone-500">Users</p>
          <p className="mt-2 text-2xl font-semibold text-stone-900">{metrics.usersCount}</p>
        </article>
        <article className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-stone-500">Cards</p>
          <p className="mt-2 text-2xl font-semibold text-stone-900">{metrics.cardsCount}</p>
        </article>
        <article className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-stone-500">Payments</p>
          <p className="mt-2 text-2xl font-semibold text-stone-900">{metrics.paymentsCount}</p>
        </article>
        <article className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-stone-500">Gross volume</p>
          <p className="mt-2 text-2xl font-semibold text-stone-900">{formatUsd(metrics.grossUsd)}</p>
        </article>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-stone-500">Succeeded payments</p>
          <p className="mt-2 text-2xl font-semibold text-stone-900">{metrics.succeededPaymentsCount}</p>
        </article>
        <article className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-stone-500">Active cards</p>
          <p className="mt-2 text-2xl font-semibold text-stone-900">{metrics.activeCardsCount}</p>
        </article>
        <article className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-stone-500">Paused cards</p>
          <p className="mt-2 text-2xl font-semibold text-stone-900">{metrics.pausedCardsCount}</p>
        </article>
        <article className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-stone-500">Archived cards</p>
          <p className="mt-2 text-2xl font-semibold text-stone-900">{metrics.archivedCardsCount}</p>
        </article>
      </div>
    </section>
  );
}
