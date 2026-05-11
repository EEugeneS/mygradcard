import { NextRequest, NextResponse } from 'next/server';

import { logAdminAuditEvent } from '@/lib/admin/audit';
import { getAdminFromRequest } from '@/lib/admin/auth';
import { listAdminUsers } from '@/lib/admin/users';

export async function GET(request: NextRequest) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    const limit = Number(searchParams.get('limit'));

    const users = await listAdminUsers({
      query: q,
      limit,
    });

    await logAdminAuditEvent({
      adminUid: admin.uid,
      adminEmail: admin.email,
      action: 'read',
      target: 'admin.users',
      detail: { q, count: users.length },
    });

    return NextResponse.json({ users, count: users.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load users.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
