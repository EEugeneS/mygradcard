const fs = require('fs');
const { cert, getApps, initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const Stripe = require('stripe');

function parseEnv(path) {
  const out = {};
  for (const raw of fs.readFileSync(path, 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i < 0) continue;
    const key = line.slice(0, i);
    let value = line.slice(i + 1);
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    out[key] = value;
  }
  return out;
}

async function main() {
  const env = parseEnv('.env.local');

  const projectId = env.FIREBASE_PROJECT_ID || env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = env.FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL;
  const privateKey = (env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY || '').replace(/\\n/g, '\n');
  const stripeSecret = env.STRIPE_SECRET_KEY;
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET;

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('Missing Firebase admin env vars.');
  }

  if (!stripeSecret || !webhookSecret) {
    throw new Error('Missing Stripe env vars.');
  }

  const eventId = `evt_local_${Date.now()}`;
  const paymentIntentId = `pi_local_${Date.now()}`;

  const evt = {
    id: eventId,
    object: 'event',
    type: 'payment_intent.succeeded',
    data: {
      object: {
        id: paymentIntentId,
        object: 'payment_intent',
        amount: 100,
        amount_received: 100,
        currency: 'usd',
        status: 'succeeded',
        metadata: {
          cardId: 'local-test-card',
          donorName: 'Local Test',
          amount: '1.00',
        },
      },
    },
  };

  const payload = JSON.stringify(evt);
  const stripe = new Stripe(stripeSecret);
  const signature = stripe.webhooks.generateTestHeaderString({
    payload,
    secret: webhookSecret,
    timestamp: Math.floor(Date.now() / 1000),
  });

  const resp = await fetch('http://localhost:3000/api/payments/webhook', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'stripe-signature': signature,
    },
    body: payload,
  });

  console.log('webhook_status', resp.status);
  console.log('webhook_body', await resp.text());

  if (getApps().length === 0) {
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
      projectId,
    });
  }

  const db = getFirestore();
  const paymentDoc = await db.collection('payments').doc(paymentIntentId).get();
  const eventDoc = await db.collection('payment_events').doc(eventId).get();

  console.log('payment_exists', paymentDoc.exists);
  if (paymentDoc.exists) {
    const data = paymentDoc.data();
    console.log('payment_status', data.status);
    console.log('payment_cardId', data.cardId);
    console.log('payment_donorName', data.donorName);
    console.log('payment_lastEventType', data.lastEventType);
  }

  console.log('event_exists', eventDoc.exists);
  if (eventDoc.exists) {
    const data = eventDoc.data();
    console.log('event_type', data.type);
    console.log('event_status', data.status);
  }
}

main().catch((error) => {
  console.error('verify_failed', error.message);
  process.exit(1);
});
