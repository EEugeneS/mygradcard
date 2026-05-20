'use client';

import { useEffect, useState } from 'react';

type AdminUserRow = {
  uid: string;
  email: string;
  name: string;
  school: string;
  revenue: number;
  createdAt: string;
};

function formatDate(value: string) {
  if (!value) return 'Unknown';
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return 'Unknown';
  return new Date(ms).toLocaleString();
}

function formatUsd(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number.isFinite(value) ? value : 0);
}

export default function AdminUsersPage() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [rows, setRows] = useState<AdminUserRow[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadUsers() {
      try {
        setLoading(true);
        setErrorMessage(null);

        const params = new URLSearchParams({
          limit: '80',
        });

        if (query.trim()) {
          params.set('q', query.trim());
        }

        const response = await fetch(`/api/admin/users?${params.toString()}`, {
          signal: controller.signal,
        });

        const payload = (await response.json()) as { users?: AdminUserRow[]; error?: string };
        if (!response.ok) {
          throw new Error(payload.error || 'Failed to load users.');
        }

        setRows(payload.users || []);
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
        setErrorMessage(error instanceof Error ? error.message : 'Failed to load users.');
      } finally {
        setLoading(false);
      }
    }

    void loadUsers();
    return () => controller.abort();
  }, [query]);

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold !text-black">Users</h2>
          <p className="mt-1 text-sm text-stone-600">Search by uid, email, or name.</p>
        </div>
        <label className="block w-full sm:max-w-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-stone-600">Search</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="email, uid, name"
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-900 outline-none ring-emerald-300 placeholder:text-stone-400 focus:ring"
          />
        </label>
      </div>

      {errorMessage ? <p className="mt-4 text-sm text-red-700">{errorMessage}</p> : null}
      {loading ? <p className="mt-4 text-sm text-stone-600">Loading users...</p> : null}

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-stone-600">
              <th className="px-2 py-2 font-medium">Email</th>
              <th className="px-2 py-2 font-medium">Name</th>
              <th className="px-2 py-2 font-medium">School</th>
              <th className="px-2 py-2 font-medium">Revenue</th>
              <th className="px-2 py-2 font-medium">UID</th>
              <th className="px-2 py-2 font-medium">Created</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.uid} className="border-b border-stone-100 align-top">
                <td className="px-2 py-2 text-stone-900">{row.email || '-'}</td>
                <td className="px-2 py-2 text-stone-800">{row.name || '-'}</td>
                <td className="px-2 py-2 text-stone-700">{row.school || '-'}</td>
                <td className="px-2 py-2 font-semibold text-stone-900">{formatUsd(row.revenue)}</td>
                <td className="px-2 py-2 font-mono text-xs text-stone-600">{row.uid}</td>
                <td className="px-2 py-2 text-stone-600">{formatDate(row.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && rows.length === 0 ? (
          <p className="mt-4 text-sm text-stone-600">No users matched your filters.</p>
        ) : null}
      </div>
    </section>
  );
}
