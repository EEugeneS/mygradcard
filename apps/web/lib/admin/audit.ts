import { getAdminDb } from '@/lib/firebase-admin';

export async function logAdminAuditEvent(params: {
  adminUid: string;
  adminEmail: string;
  action: string;
  target: string;
  detail?: Record<string, unknown>;
}) {
  try {
    const db = getAdminDb();
    await db.collection('admin_audit_logs').add({
      adminUid: params.adminUid,
      adminEmail: params.adminEmail,
      action: params.action,
      target: params.target,
      detail: params.detail || null,
      createdAt: new Date().toISOString(),
    });
  } catch {
    // Audit logging should not block admin operations.
  }
}
