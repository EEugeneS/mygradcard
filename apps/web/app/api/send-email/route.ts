import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getAdminAuthClient, getAdminDb } from '@/lib/firebase-admin';

// Lazy require nodemailer to avoid issues in environments without the package installed yet.
let nodemailer: typeof import('nodemailer');
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  nodemailer = require('nodemailer');
} catch (e) {
  nodemailer = null as any;
}

type SendEmailBody = {
  cardId: string;
  recipients: string[];
  subject: string;
  text: string;
  html?: string;
};

export async function POST(req: NextRequest) {
  if (!nodemailer) {
    return NextResponse.json({ error: 'Email service not configured (missing nodemailer).' }, { status: 500 });
  }

  let body: SendEmailBody;
  try {
    body = await req.json();
  } catch (err) {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const { cardId, recipients, subject, text, html } = body;
  if (!cardId?.trim()) {
    return NextResponse.json({ error: 'cardId required.' }, { status: 400 });
  }

  if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
    return NextResponse.json({ error: 'recipients required.' }, { status: 400 });
  }

  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Missing Authorization token.' }, { status: 401 });
  }

  const idToken = authHeader.slice(7).trim();
  let uid = '';

  try {
    const decoded = await getAdminAuthClient().verifyIdToken(idToken);
    uid = decoded.uid;
  } catch {
    return NextResponse.json({ error: 'Invalid auth token.' }, { status: 401 });
  }

  const cardSnapshot = await getAdminDb().collection('cards').doc(cardId.trim()).get();
  if (!cardSnapshot.exists) {
    return NextResponse.json({ error: 'Card not found.' }, { status: 404 });
  }

  const cardData = cardSnapshot.data() as { ownerUid?: string } | undefined;
  if (!cardData?.ownerUid || cardData.ownerUid !== uid) {
    return NextResponse.json({ error: 'Not allowed to send emails for this card.' }, { status: 403 });
  }

  // Use ADMIN_EMAIL_ALLOWLIST as the sender email, with FROM_EMAIL as fallback
  const from = process.env.ADMIN_EMAIL_ALLOWLIST?.split(',')?.[0] || process.env.FROM_EMAIL;
  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined;

  if (!from || !smtpHost || !smtpUser || !smtpPass) {
    return NextResponse.json({ error: 'SMTP not configured. Set ADMIN_EMAIL_ALLOWLIST (or FROM_EMAIL), SMTP_HOST, SMTP_USER, SMTP_PASS.' }, { status: 500 });
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort ?? 587,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  try {
    const info = await transporter.sendMail({
      from,
      to: recipients.join(','),
      subject,
      text,
      html,
    });

    return NextResponse.json({ ok: true, info });
  } catch (err: any) {
    console.error('send-email error', err?.message || err);
    return NextResponse.json({ error: err?.message || 'Failed to send email.' }, { status: 500 });
  }
}
