import type { NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { getAdminIdentityFromDecodedToken } from '@/lib/admin/access';
import { getAdminAuthClient } from '@/lib/firebase-admin';

export const ADMIN_TOKEN_COOKIE = 'admin_token';

export type AdminIdentity = {
  uid: string;
  email: string;
};

function getIdentityFromDecodedToken(decoded: { uid: string; email?: string; admin?: boolean }): AdminIdentity | null {
  return getAdminIdentityFromDecodedToken(decoded, process.env.ADMIN_EMAIL_ALLOWLIST || '');
}

export async function verifyAdminIdToken(idToken: string): Promise<AdminIdentity | null> {
  try {
    const decoded = await getAdminAuthClient().verifyIdToken(idToken, true);
    return getIdentityFromDecodedToken({
      uid: decoded.uid,
      email: decoded.email,
      admin: decoded.admin,
    });
  } catch {
    return null;
  }
}

export async function getAdminFromRequest(request: NextRequest): Promise<AdminIdentity | null> {
  const idToken = request.cookies.get(ADMIN_TOKEN_COOKIE)?.value;
  if (!idToken) return null;
  return verifyAdminIdToken(idToken);
}

export async function requireAdminPageAccess(): Promise<AdminIdentity> {
  const cookieStore = await cookies();
  const idToken = cookieStore.get(ADMIN_TOKEN_COOKIE)?.value;
  if (!idToken) {
    redirect('/admin/login');
  }

  const admin = await verifyAdminIdToken(idToken);
  if (!admin) {
    redirect('/admin/login');
  }

  return admin;
}
