import { NextRequest, NextResponse } from 'next/server';

import { logAdminAuditEvent } from '@/lib/admin/audit';
import { getAdminFromRequest } from '@/lib/admin/auth';
import { createManualPayoutRecord, getAdminPayoutReport } from '@/lib/admin/payouts';

export async function GET(request: NextRequest) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const report = await getAdminPayoutReport();
    await logAdminAuditEvent({
      adminUid: admin.uid,
      adminEmail: admin.email,
      action: 'read',
      target: 'admin.payouts',
      detail: { count: report.rows.length, totalPending: report.totalPending },
    });
    return NextResponse.json(report);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load payout report.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const receipt = formData.get('receipt');
    const record = await createManualPayoutRecord({
      ownerId: String(formData.get('ownerId') || ''),
      cardId: String(formData.get('cardId') || ''),
      amount: Number(formData.get('amount') || 0),
      method: String(formData.get('method') || ''),
      referenceId: String(formData.get('referenceId') || ''),
      notes: String(formData.get('notes') || ''),
      receipt: receipt instanceof File ? receipt : null,
      adminUid: admin.uid,
      adminEmail: admin.email,
    });

    await logAdminAuditEvent({
      adminUid: admin.uid,
      adminEmail: admin.email,
      action: 'create',
      target: 'admin.payouts.record',
      detail: { payoutId: record.id, ownerId: record.ownerId, amount: record.amount },
    });

    return NextResponse.json({ record }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to mark payout paid.';
    const status = message.includes('required') || message.includes('greater than') ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
