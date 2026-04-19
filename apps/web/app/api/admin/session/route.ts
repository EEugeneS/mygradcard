import { NextResponse } from 'next/server';

import { ADMIN_TOKEN_COOKIE, verifyAdminIdToken } from '@/lib/admin/auth';
import { logAdminAuditEvent } from '@/lib/admin/audit';

const ONE_HOUR_SECONDS = 60 * 60;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { idToken?: string };
    const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';

    if (!idToken) {
      return NextResponse.json({ error: 'idToken is required.' }, { status: 400 });
    }

    const admin = await verifyAdminIdToken(idToken);
    if (!admin) {
      return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
    }

    await logAdminAuditEvent({
      adminUid: admin.uid,
      adminEmail: admin.email,
      action: 'login',
      target: 'admin.session',
    });

    const response = NextResponse.json({ ok: true, admin });
    response.cookies.set({
      name: ADMIN_TOKEN_COOKIE,
      value: idToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: ONE_HOUR_SECONDS,
    });

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to create admin session.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
