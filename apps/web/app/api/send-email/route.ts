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

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
};

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: corsHeaders,
  });
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  });
}

export async function POST(req: NextRequest) {
  if (!nodemailer) {
    return json({ error: 'Email service not configured (missing nodemailer).' }, 500);
  }

  let body: SendEmailBody;
  try {
    body = await req.json();
  } catch (err) {
    return json({ error: 'Invalid JSON body.' }, 400);
  }

  const { cardId, recipients, subject, text, html } = body;
  if (!cardId?.trim()) {
    return json({ error: 'cardId required.' }, 400);
  }

  if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
    return json({ error: 'recipients required.' }, 400);
  }

  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return json({ error: 'Missing Authorization token.' }, 401);
  }

  const idToken = authHeader.slice(7).trim();
  let uid = '';

  try {
    const decoded = await getAdminAuthClient().verifyIdToken(idToken);
    uid = decoded.uid;
  } catch {
    return json({ error: 'Invalid auth token.' }, 401);
  }

  const cardSnapshot = await getAdminDb().collection('cards').doc(cardId.trim()).get();
  if (!cardSnapshot.exists) {
    return json({ error: 'Card not found.' }, 404);
  }

  const cardData = cardSnapshot.data() as { ownerUid?: string } | undefined;
  if (!cardData?.ownerUid || cardData.ownerUid !== uid) {
    return json({ error: 'Not allowed to send emails for this card.' }, 403);
  }

  // Use ADMIN_EMAIL_ALLOWLIST as the sender email, with FROM_EMAIL as fallback
  const from = process.env.ADMIN_EMAIL_ALLOWLIST?.split(',')?.[0] || process.env.FROM_EMAIL;
  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined;

  if (!from || !smtpHost || !smtpUser || !smtpPass) {
    return json({ error: 'SMTP not configured. Set ADMIN_EMAIL_ALLOWLIST (or FROM_EMAIL), SMTP_HOST, SMTP_USER, SMTP_PASS.' }, 500);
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

    return json({ ok: true, info });
  } catch (err: any) {
    console.error('send-email error', err?.message || err);
    return json({ error: err?.message || 'Failed to send email.' }, 500);
  }
}
