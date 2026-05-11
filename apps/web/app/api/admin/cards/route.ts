import { NextRequest, NextResponse } from 'next/server';

import { logAdminAuditEvent } from '@/lib/admin/audit';
import { getAdminFromRequest } from '@/lib/admin/auth';
import { listAdminCards } from '@/lib/admin/cards';

export async function GET(request: NextRequest) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    const status = searchParams.get('status') || 'all';
    const limit = Number(searchParams.get('limit'));

    const cards = await listAdminCards({
      query: q,
      status,
      limit,
    });

    await logAdminAuditEvent({
      adminUid: admin.uid,
      adminEmail: admin.email,
      action: 'read',
      target: 'admin.cards',
      detail: { q, status, count: cards.length },
    });

    return NextResponse.json({ cards, count: cards.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load cards.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
