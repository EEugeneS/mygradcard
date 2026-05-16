import Link from 'next/link';

import AdminLogoutButton from '../logout-button';
import { requireAdminPageAccess } from '@/lib/admin/auth';

export default async function AdminProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const admin = await requireAdminPageAccess();

  return (
    <main className="min-h-screen bg-stone-100 px-6 py-6">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <header className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Admin Console</p>
              <h1 className="mt-2 text-2xl font-semibold text-stone-900">Platform dashboard</h1>
              <p className="mt-1 text-sm text-stone-600">Signed in as {admin.email}</p>
            </div>
            <AdminLogoutButton />
          </div>

          <nav className="mt-5 flex flex-wrap gap-2">
            <Link href="/admin" className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100">
              Overview
            </Link>
            <Link href="/admin/users" className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100">
              Users
            </Link>
            <Link href="/admin/cards" className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100">
              Cards
            </Link>
            <Link href="/admin/payments" className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100">
              Payments
            </Link>
            <Link href="/admin/payouts" className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100">
              Payouts
            </Link>
            <Link href="/admin/affiliates" className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100">
              Affiliates
            </Link>
          </nav>
        </header>

        {children}
      </div>
    </main>
  );
}
