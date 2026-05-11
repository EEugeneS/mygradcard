import { NextRequest, NextResponse } from 'next/server';

import { logAdminAuditEvent } from '@/lib/admin/audit';
import { getAdminFromRequest } from '@/lib/admin/auth';
import { listAdminPayments } from '@/lib/admin/payments';

export async function GET(request: NextRequest) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    const status = searchParams.get('status') || 'all';
    const from = searchParams.get('from') || '';
    const to = searchParams.get('to') || '';
    const limit = Number(searchParams.get('limit'));

    const payments = await listAdminPayments({
      query: q,
      status,
      from,
      to,
      limit,
    });

    await logAdminAuditEvent({
      adminUid: admin.uid,
      adminEmail: admin.email,
      action: 'read',
      target: 'admin.payments',
      detail: { q, status, from, to, count: payments.length },
    });

    return NextResponse.json({ payments, count: payments.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load payments.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
