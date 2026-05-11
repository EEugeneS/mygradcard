import { NextRequest, NextResponse } from 'next/server';

import { ADMIN_TOKEN_COOKIE, verifyAdminIdToken } from '@/lib/admin/auth';
import { logAdminAuditEvent } from '@/lib/admin/audit';

export async function POST(request: NextRequest) {
  const token = request.cookies.get(ADMIN_TOKEN_COOKIE)?.value;

  if (token) {
    const admin = await verifyAdminIdToken(token);
    if (admin) {
      await logAdminAuditEvent({
        adminUid: admin.uid,
        adminEmail: admin.email,
        action: 'logout',
        target: 'admin.session',
      });
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: ADMIN_TOKEN_COOKIE,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  return response;
}
