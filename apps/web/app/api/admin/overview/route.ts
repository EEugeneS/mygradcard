import { NextRequest, NextResponse } from 'next/server';

import { getAdminFromRequest } from '@/lib/admin/auth';
import { logAdminAuditEvent } from '@/lib/admin/audit';
import { getAdminOverviewMetrics } from '@/lib/admin/overview';

export async function GET(request: NextRequest) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const metrics = await getAdminOverviewMetrics();
    await logAdminAuditEvent({
      adminUid: admin.uid,
      adminEmail: admin.email,
      action: 'read',
      target: 'admin.overview',
    });
    return NextResponse.json({ admin, metrics });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load admin metrics.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
