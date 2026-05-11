'use client';

import { useEffect, useState } from 'react';

type AdminAffiliateRow = {
  affiliateCode: string;
  paymentsCount: number;
  succeededPaymentsCount: number;
  generatedUsd: number;
  uniqueCards: number;
};

function formatUsd(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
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
        Phase 3 attribution report from affiliate-tagged payments. Activations are represented by succeeded payments for now.
      </p>

      {errorMessage ? <p className="mt-4 text-sm text-red-700">{errorMessage}</p> : null}
      {loading ? <p className="mt-4 text-sm text-stone-600">Loading affiliate report...</p> : null}

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-stone-600">
              <th className="px-2 py-2 font-medium">Affiliate Code</th>
              <th className="px-2 py-2 font-medium">Total Payments</th>
              <th className="px-2 py-2 font-medium">Succeeded</th>
              <th className="px-2 py-2 font-medium">Generated</th>
              <th className="px-2 py-2 font-medium">Unique Cards</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.affiliateCode} className="border-b border-stone-100 align-top">
                <td className="px-2 py-2 font-mono text-xs text-stone-800">{row.affiliateCode}</td>
                <td className="px-2 py-2 text-stone-700">{row.paymentsCount}</td>
                <td className="px-2 py-2 text-stone-700">{row.succeededPaymentsCount}</td>
                <td className="px-2 py-2 text-stone-900">{formatUsd(row.generatedUsd)}</td>
                <td className="px-2 py-2 text-stone-700">{row.uniqueCards}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && rows.length === 0 ? (
          <p className="mt-4 text-sm text-stone-600">No affiliate-attributed payments yet.</p>
        ) : null}
      </div>
    </section>
  );
}
