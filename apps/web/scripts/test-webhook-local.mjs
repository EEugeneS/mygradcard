import Stripe from 'stripe';

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
const webUrl = process.env.WEB_URL || 'http://localhost:3000';

if (!webhookSecret) {
  console.error('Missing STRIPE_WEBHOOK_SECRET in environment.');
  process.exit(2);
}

async function run() {
  const stripe = new Stripe('sk_test_dummy', { apiVersion: '2022-11-15' });

  // craft a fake payment_intent.succeeded payload
  const intent = {
    id: 'pi_test_local_' + Date.now(),
    object: 'payment_intent',
    amount: 5000,
    amount_received: 5000,
    currency: 'usd',
    status: 'succeeded',
    metadata: {
      cardId: 'test_card_123',
      donorName: 'Local Test',
      affiliateCode: 'local',
    },
  };

  const event = {
    id: 'evt_test_' + Date.now(),
    object: 'event',
    api_version: '2022-11-15',
    type: 'payment_intent.succeeded',
    data: { object: intent },
    created: Math.floor(Date.now() / 1000),
  };

  const payload = JSON.stringify(event);

  const header = stripe.webhooks.generateTestHeaderString({ payload, secret: webhookSecret });

  console.log('Sending test event to', `${webUrl}/api/payments/webhook`);

  const res = await fetch(`${webUrl}/api/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain',
      'Stripe-Signature': header,
    },
    body: payload,
  });

  const text = await res.text();
  console.log('Response status:', res.status);
  console.log('Response body:', text);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
