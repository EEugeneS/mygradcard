import { NextRequest, NextResponse } from 'next/server';

import { logAdminAuditEvent } from '@/lib/admin/audit';
import { getAdminFromRequest } from '@/lib/admin/auth';
import { createDistributor, listAffiliateReportRows } from '@/lib/admin/affiliates';

export async function GET(request: NextRequest) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const limit = Number(searchParams.get('limit'));

    const affiliates = await listAffiliateReportRows({ limit, baseUrl: new URL(request.url).origin });

    await logAdminAuditEvent({
      adminUid: admin.uid,
      adminEmail: admin.email,
      action: 'read',
      target: 'admin.affiliates',
      detail: { count: affiliates.length },
    });

    return NextResponse.json({ affiliates, count: affiliates.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load affiliate report.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { name?: unknown };
    const name = typeof body.name === 'string' ? body.name : '';

    const distributor = await createDistributor({
      name,
      adminUid: admin.uid,
      adminEmail: admin.email,
      baseUrl: new URL(request.url).origin,
    });

    await logAdminAuditEvent({
      adminUid: admin.uid,
      adminEmail: admin.email,
      action: 'create',
      target: 'admin.affiliates.distributor',
      detail: { code: distributor.code, name: distributor.name },
    });

    return NextResponse.json({ distributor }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create distributor.';
    return NextResponse.json({ error: message }, { status: message.includes('required') ? 400 : 500 });
  }
}
