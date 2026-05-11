'use client';

import { useEffect, useState } from 'react';

type AdminCardStatus = 'draft' | 'active' | 'paused' | 'archived';

type AdminCardRow = {
  id: string;
  ownerUid: string;
  title: string;
  message: string;
  status: AdminCardStatus;
  shareSlug: string;
  shareCount: number;
  createdAt: string;
};

function formatDate(value: string) {
  if (!value) return 'Unknown';
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return 'Unknown';
  return new Date(ms).toLocaleString();
}

export default function AdminCardsPage() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | AdminCardStatus>('all');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [rows, setRows] = useState<AdminCardRow[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCards() {
      try {
        setLoading(true);
        setErrorMessage(null);

        const params = new URLSearchParams({
          status,
          limit: '100',
        });

        if (query.trim()) {
          params.set('q', query.trim());
        }

        const response = await fetch(`/api/admin/cards?${params.toString()}`, {
          signal: controller.signal,
        });

        const payload = (await response.json()) as { cards?: AdminCardRow[]; error?: string };
        if (!response.ok) {
          throw new Error(payload.error || 'Failed to load cards.');
        }

        setRows(payload.cards || []);
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
        setErrorMessage(error instanceof Error ? error.message : 'Failed to load cards.');
      } finally {
        setLoading(false);
      }
    }

    void loadCards();
    return () => controller.abort();
  }, [query, status]);

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-stone-900">Cards</h2>
          <p className="mt-1 text-sm text-stone-600">Filter by lifecycle status and keyword.</p>
        </div>

        <div className="grid w-full gap-2 sm:grid-cols-2 lg:w-auto">
          <label>
            <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-stone-600">Status</span>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as 'all' | AdminCardStatus)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none ring-emerald-300 focus:ring"
            >
              <option value="all">All</option>
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="archived">Archived</option>
            </select>
          </label>

          <label>
            <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-stone-600">Search</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="title, owner, slug"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 outline-none ring-emerald-300 placeholder:text-stone-400 focus:ring"
            />
          </label>
        </div>
      </div>

      {errorMessage ? <p className="mt-4 text-sm text-red-700">{errorMessage}</p> : null}
      {loading ? <p className="mt-4 text-sm text-stone-600">Loading cards...</p> : null}

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-stone-600">
              <th className="px-2 py-2 font-medium">Title</th>
              <th className="px-2 py-2 font-medium">Status</th>
              <th className="px-2 py-2 font-medium">Owner UID</th>
              <th className="px-2 py-2 font-medium">Slug</th>
              <th className="px-2 py-2 font-medium">Shares</th>
              <th className="px-2 py-2 font-medium">Created</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-stone-100 align-top">
                <td className="px-2 py-2 text-stone-900">{row.title || '(untitled)'}</td>
                <td className="px-2 py-2 capitalize text-stone-700">{row.status}</td>
                <td className="px-2 py-2 font-mono text-xs text-stone-600">{row.ownerUid || '-'}</td>
                <td className="px-2 py-2 font-mono text-xs text-stone-600">{row.shareSlug || '-'}</td>
                <td className="px-2 py-2 text-stone-700">{row.shareCount}</td>
                <td className="px-2 py-2 text-stone-600">{formatDate(row.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && rows.length === 0 ? (
          <p className="mt-4 text-sm text-stone-600">No cards matched your filters.</p>
        ) : null}
      </div>
    </section>
  );
}
