'use client';

import { useEffect, useState } from 'react';

type AdminAffiliateRow = {
  affiliateCode: string;
  affiliateUid: string;
  affiliateName: string;
  affiliateEmail: string;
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
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [rows, setRows] = useState<AdminAffiliateRow[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadReport() {
      try {
        setLoading(true);
        setErrorMessage(null);

        const response = await fetch('/api/admin/affiliates?limit=120', {
          signal: controller.signal,
        });

        const payload = (await response.json()) as { affiliates?: AdminAffiliateRow[]; error?: string };
        if (!response.ok) {
          throw new Error(payload.error || 'Failed to load affiliate report.');
        }

        setRows(payload.affiliates || []);
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
        setErrorMessage(error instanceof Error ? error.message : 'Failed to load affiliate report.');
      } finally {
        setLoading(false);
      }
    }

    void loadReport();
    return () => controller.abort();
  }, []);

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <h2 className="text-xl font-semibold text-stone-900">Affiliates</h2>
      <p className="mt-1 text-sm text-stone-600">
        Track which users signed up through each distributor link and how much those referred users have raised.
      </p>

      {errorMessage ? <p className="mt-4 text-sm text-red-700">{errorMessage}</p> : null}
      {loading ? <p className="mt-4 text-sm text-stone-600">Loading affiliate report...</p> : null}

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
                <td className="px-2 py-3 font-mono text-xs text-stone-800">{row.affiliateCode}</td>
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
