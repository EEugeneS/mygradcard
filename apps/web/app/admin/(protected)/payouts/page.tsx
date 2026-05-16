'use client';

import { useEffect, useMemo, useState } from 'react';

type AdminPayoutProfile = {
  uid: string;
  name: string;
  routingNumber: string;
  accountNumber: string;
  updatedAt: string;
};

type AdminPayoutRecord = {
  id: string;
  ownerId: string;
  cardId: string;
  amount: number;
  method: string;
  referenceId: string;
  receiptUrl: string;
  notes: string;
  createdAt: string;
  createdByAdminEmail: string;
};

type AdminPayoutHistoryRow = AdminPayoutRecord & {
  userName: string;
  userEmail: string;
  cardTitle: string;
};

type AdminPayoutRow = {
  ownerId: string;
  userName: string;
  userEmail: string;
  cardId: string;
  cardTitle: string;
  totalRaised: number;
  alreadyPaid: number;
  pendingPayout: number;
  payoutProfile: AdminPayoutProfile | null;
};

type AdminPayoutReport = {
  rows: AdminPayoutRow[];
  history: AdminPayoutHistoryRow[];
  totalPending: number;
  usersReady: number;
  missingPayoutDetails: number;
  error?: string;
};

function formatUsd(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

function formatDate(value: string) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function hasPayoutProfile(profile: AdminPayoutProfile | null) {
  return !!profile?.name && !!profile.routingNumber && !!profile.accountNumber;
}

export default function AdminPayoutsPage() {
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [report, setReport] = useState<AdminPayoutReport>({
    rows: [],
    history: [],
    totalPending: 0,
    usersReady: 0,
    missingPayoutDetails: 0,
  });
  const [filter, setFilter] = useState<'all' | 'ready' | 'missing'>('all');
  const [query, setQuery] = useState('');
  const [historyQuery, setHistoryQuery] = useState('');
  const [modalRow, setModalRow] = useState<AdminPayoutRow | null>(null);
  const [detailsRow, setDetailsRow] = useState<AdminPayoutRow | null>(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('');
  const [referenceId, setReferenceId] = useState('');
  const [notes, setNotes] = useState('');
  const [receipt, setReceipt] = useState<File | null>(null);

  async function loadReport(signal?: AbortSignal) {
    try {
      setLoading(true);
      setErrorMessage(null);
      const response = await fetch('/api/admin/payouts', { signal });
      const payload = (await response.json()) as AdminPayoutReport;
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to load payout report.');
      }
      setReport(payload);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void loadReport(controller.signal).catch((error) => {
      if ((error as Error).name === 'AbortError') return;
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load payout report.');
    });
    return () => controller.abort();
  }, []);

  const filteredRows = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return report.rows.filter((row) => {
      const ready = hasPayoutProfile(row.payoutProfile);
      if (filter === 'ready' && !ready) return false;
      if (filter === 'missing' && ready) return false;
      if (!keyword) return true;
      return (
        row.userName.toLowerCase().includes(keyword) ||
        row.userEmail.toLowerCase().includes(keyword) ||
        row.cardTitle.toLowerCase().includes(keyword) ||
        row.ownerId.toLowerCase().includes(keyword)
      );
    });
  }, [filter, query, report.rows]);

  const filteredHistory = useMemo(() => {
    const keyword = historyQuery.trim().toLowerCase();
    if (!keyword) return report.history;
    return report.history.filter((record) => {
      return (
        record.userName.toLowerCase().includes(keyword) ||
        record.userEmail.toLowerCase().includes(keyword) ||
        record.cardTitle.toLowerCase().includes(keyword) ||
        record.referenceId.toLowerCase().includes(keyword) ||
        record.method.toLowerCase().includes(keyword)
      );
    });
  }, [historyQuery, report.history]);

  function openPayoutModal(row: AdminPayoutRow) {
    setModalRow(row);
    setDetailsRow(null);
    setAmount(row.pendingPayout.toFixed(2));
    setMethod('Bank transfer');
    setReferenceId('');
    setNotes('');
    setReceipt(null);
    setSuccessMessage(null);
    setErrorMessage(null);
  }

  function closePayoutModal() {
    if (submitting) return;
    setModalRow(null);
    setReceipt(null);
  }

  function openPayoutDetails(row: AdminPayoutRow) {
    setDetailsRow(row);
    setSuccessMessage(null);
    setErrorMessage(null);
  }

  function closePayoutDetails() {
    setDetailsRow(null);
  }

  async function onMarkPaid() {
    if (!modalRow || submitting) return;

    try {
      setSubmitting(true);
      setErrorMessage(null);
      setSuccessMessage(null);
      const formData = new FormData();
      formData.set('ownerId', modalRow.ownerId);
      formData.set('cardId', modalRow.cardId);
      formData.set('amount', amount);
      formData.set('method', method);
      formData.set('referenceId', referenceId);
      formData.set('notes', notes);
      if (receipt) {
        formData.set('receipt', receipt);
      }

      const response = await fetch('/api/admin/payouts', {
        method: 'POST',
        body: formData,
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to mark payout paid.');
      }

      setSuccessMessage('Payout marked as paid.');
      setModalRow(null);
      await loadReport();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to mark payout paid.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-semibold !text-black">Pending Payouts</h2>
        <p className="mt-1 text-sm text-stone-600">
          Users with unpaid successful donations are listed here. Only users with saved payout details can be marked as paid.
        </p>

        {errorMessage ? <p className="mt-4 text-sm text-red-700">{errorMessage}</p> : null}
        {successMessage ? <p className="mt-4 text-sm text-emerald-700">{successMessage}</p> : null}
        {loading ? <p className="mt-4 text-sm text-stone-600">Loading payouts...</p> : null}

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {(['all', 'ready', 'missing'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setFilter(option)}
                className={`rounded-full border px-4 py-2 text-sm font-medium ${
                  filter === option
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-stone-300 text-stone-700 hover:bg-stone-100'
                }`}
              >
                {option === 'all' ? 'All' : option === 'ready' ? 'Ready' : 'Missing details'}
              </button>
            ))}
          </div>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search user, email, card"
            className="min-h-10 rounded-lg border border-stone-300 px-3 text-sm text-black outline-none placeholder:text-stone-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-stone-600">
                <th className="px-2 py-2 font-medium">User</th>
                <th className="px-2 py-2 font-medium">Card</th>
                <th className="px-2 py-2 font-medium">Raised</th>
                <th className="px-2 py-2 font-medium">Paid</th>
                <th className="px-2 py-2 font-medium">Pending</th>
                <th className="px-2 py-2 font-medium">Details</th>
                <th className="px-2 py-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row) => {
                const ready = hasPayoutProfile(row.payoutProfile);
                return (
                  <tr key={row.ownerId} className="border-b border-stone-100 align-top hover:bg-stone-50">
                    <td className="px-2 py-3">
                      <p className="font-medium text-stone-900">{row.userName}</p>
                      <p className="text-xs text-stone-500">{row.userEmail || row.ownerId}</p>
                    </td>
                    <td className="px-2 py-3">
                      <button
                        type="button"
                        onClick={() => openPayoutDetails(row)}
                        className="text-left font-medium text-indigo-700 underline-offset-2 hover:text-indigo-900 hover:underline"
                      >
                        {row.cardTitle}
                      </button>
                    </td>
                    <td className="px-2 py-3 text-stone-700">{formatUsd(row.totalRaised)}</td>
                    <td className="px-2 py-3 text-stone-700">{formatUsd(row.alreadyPaid)}</td>
                    <td className="px-2 py-3 font-medium text-stone-900">{formatUsd(row.pendingPayout)}</td>
                    <td className="px-2 py-3">
                      <span className={`rounded-full px-2 py-1 text-xs font-medium ${ready ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {ready ? 'Ready' : 'Missing'}
                      </span>
                    </td>
                    <td className="px-2 py-3">
                      <button
                        type="button"
                        onClick={() => openPayoutModal(row)}
                        disabled={!ready}
                        className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white disabled:cursor-not-allowed disabled:bg-stone-300"
                      >
                        Payout
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!loading && filteredRows.length === 0 ? (
            <p className="mt-4 text-sm text-stone-600">No pending payouts matched your filters.</p>
          ) : null}
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold !text-black">Payout History</h2>
            <p className="mt-1 text-sm text-stone-600">Search previous manual payout records and receipts.</p>
          </div>
          <input
            value={historyQuery}
            onChange={(event) => setHistoryQuery(event.target.value)}
            placeholder="Search history"
            className="min-h-10 rounded-lg border border-stone-300 px-3 text-sm text-black outline-none placeholder:text-stone-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-stone-600">
                <th className="px-2 py-2 font-medium">User</th>
                <th className="px-2 py-2 font-medium">Card</th>
                <th className="px-2 py-2 font-medium">Amount</th>
                <th className="px-2 py-2 font-medium">Method</th>
                <th className="px-2 py-2 font-medium">Reference</th>
                <th className="px-2 py-2 font-medium">Receipt</th>
                <th className="px-2 py-2 font-medium">Paid At</th>
                <th className="px-2 py-2 font-medium">Admin</th>
              </tr>
            </thead>
            <tbody>
              {filteredHistory.map((record) => (
                <tr key={record.id} className="border-b border-stone-100 align-top">
                  <td className="px-2 py-3">
                    <p className="font-medium text-stone-900">{record.userName}</p>
                    <p className="text-xs text-stone-500">{record.userEmail || record.ownerId}</p>
                  </td>
                  <td className="px-2 py-3 text-stone-700">{record.cardTitle}</td>
                  <td className="px-2 py-3 font-medium text-stone-900">{formatUsd(record.amount)}</td>
                  <td className="px-2 py-3 text-stone-700">{record.method || '-'}</td>
                  <td className="px-2 py-3 text-stone-700">{record.referenceId || '-'}</td>
                  <td className="px-2 py-3">
                    {record.receiptUrl ? (
                      <a className="text-indigo-600 hover:text-indigo-800" href={record.receiptUrl} target="_blank" rel="noreferrer">
                        View
                      </a>
                    ) : (
                      <span className="text-stone-500">-</span>
                    )}
                  </td>
                  <td className="px-2 py-3 text-stone-700">{formatDate(record.createdAt)}</td>
                  <td className="px-2 py-3 text-stone-700">{record.createdByAdminEmail || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && filteredHistory.length === 0 ? (
            <p className="mt-4 text-sm text-stone-600">No payout history matched your search.</p>
          ) : null}
        </div>
      </div>

      {detailsRow ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-black">Payout Details</h3>
                <p className="mt-1 text-sm text-stone-600">{detailsRow.userName} · {detailsRow.cardTitle}</p>
              </div>
              <button type="button" className="text-sm font-medium text-stone-500 hover:text-stone-900" onClick={closePayoutDetails}>
                Close
              </button>
            </div>

            <div className="mt-4 grid gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Status</p>
                <p className={hasPayoutProfile(detailsRow.payoutProfile) ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700'}>
                  {hasPayoutProfile(detailsRow.payoutProfile) ? 'Ready for payout' : 'Missing payout details'}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Raised</p>
                  <p className="font-semibold text-stone-900">{formatUsd(detailsRow.totalRaised)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Pending</p>
                  <p className="font-semibold text-stone-900">{formatUsd(detailsRow.pendingPayout)}</p>
                </div>
              </div>
              <div className="border-t border-stone-200 pt-3">
                <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Name</p>
                <p className="text-stone-900">{detailsRow.payoutProfile?.name || '-'}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Routing Number</p>
                  <p className="break-words text-stone-900">{detailsRow.payoutProfile?.routingNumber || '-'}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Account Number</p>
                  <p className="break-words text-stone-900">{detailsRow.payoutProfile?.accountNumber || '-'}</p>
                </div>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Last Updated</p>
                <p className="text-stone-900">{formatDate(detailsRow.payoutProfile?.updatedAt || '')}</p>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => openPayoutModal(detailsRow)}
                disabled={!hasPayoutProfile(detailsRow.payoutProfile)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                Payout
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {modalRow ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-black">Mark Payout Paid</h3>
                <p className="mt-1 text-sm text-stone-600">{modalRow.userName} · {modalRow.cardTitle}</p>
              </div>
              <button type="button" className="text-sm font-medium text-stone-500 hover:text-stone-900" onClick={closePayoutModal}>
                Close
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm text-stone-700">
              <p>Pending amount: <span className="font-semibold text-stone-900">{formatUsd(modalRow.pendingPayout)}</span></p>
              <p>Name: {modalRow.payoutProfile?.name || '-'}</p>
              <p>Routing number: {modalRow.payoutProfile?.routingNumber || '-'}</p>
              <p>Account number: {modalRow.payoutProfile?.accountNumber || '-'}</p>
            </div>

            <div className="mt-4 space-y-3">
              <input className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-black placeholder:text-stone-400" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Amount" />
              <input className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-black placeholder:text-stone-400" value={method} onChange={(event) => setMethod(event.target.value)} placeholder="Payment method" />
              <input className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-black placeholder:text-stone-400" value={referenceId} onChange={(event) => setReferenceId(event.target.value)} placeholder="Reference ID" />
              <textarea className="min-h-20 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-black placeholder:text-stone-400" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Admin notes" />
              <input type="file" accept="image/*" onChange={(event) => setReceipt(event.target.files?.[0] || null)} className="w-full text-sm text-stone-700" />
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={closePayoutModal} disabled={submitting} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100">
                Cancel
              </button>
              <button type="button" onClick={() => void onMarkPaid()} disabled={submitting} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:bg-stone-300">
                {submitting ? 'Saving...' : 'Mark Paid'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
