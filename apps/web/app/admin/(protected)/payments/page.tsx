'use client';

import { useEffect, useState } from 'react';

type AdminPaymentStatus = 'pending' | 'processing' | 'succeeded' | 'failed' | 'canceled';

type AdminPaymentRow = {
  id: string;
  paymentIntentId: string;
  cardId: string;
  donorName: string;
  amount: number;
  currency: string;
  status: AdminPaymentStatus;
  createdAt: string;
};

function formatDate(value: string) {
  if (!value) return 'Unknown';
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return 'Unknown';
  return new Date(ms).toLocaleString();
}

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: (currency || 'usd').toUpperCase(),
  }).format(amount);
}

export default function AdminPaymentsPage() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | AdminPaymentStatus>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [rows, setRows] = useState<AdminPaymentRow[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPayments() {
      try {
        setLoading(true);
        setErrorMessage(null);

        const params = new URLSearchParams({
          status,
          limit: '120',
        });

        if (query.trim()) params.set('q', query.trim());
        if (from) params.set('from', from);
        if (to) params.set('to', to);

        const response = await fetch(`/api/admin/payments?${params.toString()}`, {
          signal: controller.signal,
        });

        const payload = (await response.json()) as { payments?: AdminPaymentRow[]; error?: string };
        if (!response.ok) {
          throw new Error(payload.error || 'Failed to load payments.');
        }

        setRows(payload.payments || []);
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
        setErrorMessage(error instanceof Error ? error.message : 'Failed to load payments.');
      } finally {
        setLoading(false);
      }
    }

    void loadPayments();
    return () => controller.abort();
  }, [query, status, from, to]);

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3">
        <div>
          <h2 className="text-xl font-semibold text-stone-900">Payments</h2>
          <p className="mt-1 text-sm text-stone-600">Filter by status, date, and keyword.</p>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label>
            <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-stone-600">Status</span>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as 'all' | AdminPaymentStatus)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none ring-emerald-300 focus:ring"
            >
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="succeeded">Succeeded</option>
              <option value="failed">Failed</option>
              <option value="canceled">Canceled</option>
            </select>
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-stone-600">From</span>
            <input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none ring-emerald-300 focus:ring"
            />
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-stone-600">To</span>
            <input
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none ring-emerald-300 focus:ring"
            />
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-stone-600">Search</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="intent, card, donor"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 outline-none ring-emerald-300 placeholder:text-stone-400 focus:ring"
            />
          </label>
        </div>
      </div>

      {errorMessage ? <p className="mt-4 text-sm text-red-700">{errorMessage}</p> : null}
      {loading ? <p className="mt-4 text-sm text-stone-600">Loading payments...</p> : null}

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-stone-600">
              <th className="px-2 py-2 font-medium">Amount</th>
              <th className="px-2 py-2 font-medium">Status</th>
              <th className="px-2 py-2 font-medium">Donor</th>
              <th className="px-2 py-2 font-medium">Card ID</th>
              <th className="px-2 py-2 font-medium">Intent ID</th>
              <th className="px-2 py-2 font-medium">Created</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-stone-100 align-top">
                <td className="px-2 py-2 text-stone-900">{formatMoney(row.amount, row.currency)}</td>
                <td className="px-2 py-2 capitalize text-stone-700">{row.status}</td>
                <td className="px-2 py-2 text-stone-700">{row.donorName || '-'}</td>
                <td className="px-2 py-2 font-mono text-xs text-stone-600">{row.cardId || '-'}</td>
                <td className="px-2 py-2 font-mono text-xs text-stone-600">{row.paymentIntentId || '-'}</td>
                <td className="px-2 py-2 text-stone-600">{formatDate(row.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && rows.length === 0 ? (
          <p className="mt-4 text-sm text-stone-600">No payments matched your filters.</p>
        ) : null}
      </div>
    </section>
  );
}
