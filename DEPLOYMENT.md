# Deployment Handoff Checklist

Use this checklist before promoting the MVP to production. Items marked Owner require access to
Vercel, Firebase, Stripe, DNS, or email provider accounts.

## 1. Vercel

- Owner: Set project root to `apps/web`.
- Owner: Configure production environment variables:
  - `NEXT_PUBLIC_FIREBASE_API_KEY`
  - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
  - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
  - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
  - `NEXT_PUBLIC_FIREBASE_APP_ID`
  - `FIREBASE_PROJECT_ID`
  - `FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL`
  - `FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY`
  - `STRIPE_SECRET_KEY`
  - `STRIPE_WEBHOOK_SECRET`
  - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
  - `ADMIN_EMAIL_ALLOWLIST`
  - `SMTP_HOST`
  - `SMTP_PORT`
  - `SMTP_USER`
  - `SMTP_PASS`
  - `FROM_EMAIL` or an admin email usable as sender
- Owner: Attach production custom domain.
- Developer: Run `npm run build` from `apps/web` before deployment.

## 2. Firebase

- Owner: Create or confirm production Firebase project.
- Owner: Create the service account used by web server routes.
- Owner: Deploy `firestore.rules` and `storage.rules`.
- Owner: Create approved admin Firebase Auth users.
- Owner: Add admin emails to `ADMIN_EMAIL_ALLOWLIST` or set Firebase custom claim `{ admin: true }`.
- Developer: Confirm payment reads use `payments.ownerId` and client writes to `payments` are blocked.

## 3. Stripe

- Owner: Configure Stripe keys in Vercel.
- Owner: Create production webhook endpoint:
  - URL: `https://<domain>/api/payments/webhook`
  - Events: `payment_intent.created`, `payment_intent.succeeded`, `payment_intent.payment_failed`, `payment_intent.canceled`
- Owner: Store the endpoint signing secret as `STRIPE_WEBHOOK_SECRET`.
- Developer: Confirm donation amount limits are acceptable:
  - Minimum: `$1.00`
  - Maximum: `$5,000.00`
- Owner + Developer: Decide payout model before enabling real transfers.

## 4. Email Sending

- Owner: Configure SMTP provider and credentials in Vercel.
- Developer: Test campaign email sending from the mobile app against production web URL.

## 5. Smoke Test

Run this full flow in Stripe test mode before accepting production traffic:

1. Create a Firebase user in the mobile app.
2. Complete onboarding and publish a card.
3. Open the public card URL from the generated share link.
4. Submit a test donation.
5. Confirm Stripe webhook writes:
   - `payments/{paymentIntentId}`
   - `payment_events/{stripeEventId}`
6. Refresh mobile Activity and confirm the donation appears.
7. Open `/admin/payments` and confirm the payment is visible.
8. Send campaign email from mobile and confirm the email is delivered.

## 6. Payout Follow-Up

Payout is not implemented yet. Before building it, confirm:

- Stripe Connect is enabled.
- Whether transfers are immediate, scheduled, or admin-approved.
- Platform fee amount or percentage.
- Whether Stripe fees are absorbed by the platform or card owner.
- Required KYC/onboarding flow for card owners.
- Data model for `payout_accounts` and `payouts`.
