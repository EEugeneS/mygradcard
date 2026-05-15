'use client';

import { useEffect, useState } from 'react';

type AdminAffiliateRow = {
  affiliateCode: string;
  affiliateUid: string;
  affiliateName: string;
  affiliateEmail: string;
  affiliateLink: string;
  referredUsersCount: number;
  activatedUsersCount: number;
  totalRaisedUsd: number;
  referredUsers: {
    uid: string;
    name: string;
    email: string;
    raisedUsd: number;
    signedUpAt: string;
  }[];
};

type AdminDistributor = {
  name: string;
  code: string;
  link: string;
};

function formatUsd(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

function formatDate(value: string) {
  if (!value) {
    return '-';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '-';
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export default function AdminAffiliatesPage() {
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createMessage, setCreateMessage] = useState<string | null>(null);
  const [distributorName, setDistributorName] = useState('');
  const [createdDistributor, setCreatedDistributor] = useState<AdminDistributor | null>(null);
  const [rows, setRows] = useState<AdminAffiliateRow[]>([]);

  async function loadReport(signal?: AbortSignal) {
    setLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/admin/affiliates?limit=120', {
        signal,
      });

      const payload = (await response.json()) as { affiliates?: AdminAffiliateRow[]; error?: string };
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to load affiliate report.');
      }

      setRows(payload.affiliates || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadInitialReport() {
      try {
        await loadReport(controller.signal);
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
        setErrorMessage(error instanceof Error ? error.message : 'Failed to load affiliate report.');
      }
    }

    void loadInitialReport();
    return () => controller.abort();
  }, []);

  async function onCreateDistributor() {
    const name = distributorName.trim();
    if (!name || creating) {
      return;
    }

    try {
      setCreating(true);
      setErrorMessage(null);
      setCreateMessage(null);
      setCreatedDistributor(null);

      const response = await fetch('/api/admin/affiliates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });

      const payload = (await response.json()) as { distributor?: AdminDistributor; error?: string };
      if (!response.ok || !payload.distributor) {
        throw new Error(payload.error || 'Failed to create distributor.');
      }

      setDistributorName('');
      setCreatedDistributor(payload.distributor);
      setCreateMessage('Distributor link created.');
      await loadReport();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to create distributor.');
    } finally {
      setCreating(false);
    }
  }

  async function copyLink(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCreateMessage('Link copied.');
    } catch {
      setCreateMessage('Select and copy the link manually.');
    }
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <h2 className="text-xl font-semibold text-stone-900">Affiliates</h2>
      <p className="mt-1 text-sm text-stone-600">
        Track which users signed up through each distributor link and how much those referred users have raised.
      </p>

      {errorMessage ? <p className="mt-4 text-sm text-red-700">{errorMessage}</p> : null}
      {createMessage ? <p className="mt-4 text-sm text-emerald-700">{createMessage}</p> : null}
      {loading ? <p className="mt-4 text-sm text-stone-600">Loading affiliate report...</p> : null}

      <div className="mt-5 rounded-xl border border-stone-200 bg-stone-50 p-4">
        <label className="text-sm font-medium text-stone-700" htmlFor="distributor-name">
          Distributor name
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            id="distributor-name"
            value={distributorName}
            onChange={(event) => setDistributorName(event.target.value)}
            placeholder="Enter distributor name"
            className="min-h-10 flex-1 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
          <button
            type="button"
            onClick={() => void onCreateDistributor()}
            disabled={creating || !distributorName.trim()}
            className="min-h-10 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            {creating ? 'Generating...' : 'Generate Link'}
          </button>
        </div>

        {createdDistributor ? (
          <div className="mt-3 rounded-lg border border-emerald-200 bg-white p-3">
            <p className="text-sm font-medium text-stone-900">{createdDistributor.name}</p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
              <code className="min-w-0 flex-1 overflow-hidden text-ellipsis rounded-md bg-stone-100 px-2 py-1 text-xs text-stone-700">
                {createdDistributor.link}
              </code>
              <button
                type="button"
                onClick={() => void copyLink(createdDistributor.link)}
                className="rounded-md border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
              >
                Copy
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-stone-600">
              <th className="px-2 py-2 font-medium">Distributor</th>
              <th className="px-2 py-2 font-medium">Code</th>
              <th className="px-2 py-2 font-medium">Referred Users</th>
              <th className="px-2 py-2 font-medium">Raised</th>
              <th className="px-2 py-2 font-medium">Users</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.affiliateCode} className="border-b border-stone-100 align-top">
                <td className="px-2 py-3">
                  <p className="font-medium text-stone-900">{row.affiliateName}</p>
                  <p className="text-xs text-stone-500">{row.affiliateEmail || row.affiliateUid || '-'}</p>
                </td>
                <td className="px-2 py-3">
                  <p className="font-mono text-xs text-stone-800">{row.affiliateCode}</p>
                  {row.affiliateLink ? (
                    <button
                      type="button"
                      onClick={() => void copyLink(row.affiliateLink)}
                      className="mt-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
                    >
                      Copy link
                    </button>
                  ) : null}
                </td>
                <td className="px-2 py-3 text-stone-700">
                  {row.referredUsersCount}
                  <span className="ml-1 text-xs text-stone-500">({row.activatedUsersCount} raised)</span>
                </td>
                <td className="px-2 py-3 font-medium text-stone-900">{formatUsd(row.totalRaisedUsd)}</td>
                <td className="px-2 py-3">
                  <div className="space-y-2">
                    {row.referredUsers.map((user) => (
                      <div key={user.uid} className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-medium text-stone-900">{user.name}</p>
                          <p className="text-sm font-medium text-stone-900">{formatUsd(user.raisedUsd)}</p>
                        </div>
                        <p className="mt-0.5 text-xs text-stone-500">
                          {user.email || user.uid} · Signed up {formatDate(user.signedUpAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && rows.length === 0 ? (
          <p className="mt-4 text-sm text-stone-600">No referred signups yet.</p>
        ) : null}
      </div>
    </section>
  );
}
