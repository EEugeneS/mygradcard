This app serves the public donor-facing fundraising card pages.

## Local Development

Install dependencies and start the dev server:

```bash
npm install
npm run dev
```

Open `http://localhost:3000/card/<share-slug>` to test a published card page.

## Environment Variables

The public card page reads from Firebase directly in the browser. Configure the following variables in Vercel or your local `.env.local` file:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

The Stripe webhook and payment persistence routes also require server-side Firebase service account credentials:

- `FIREBASE_PROJECT_ID` (recommended; falls back to `NEXT_PUBLIC_FIREBASE_PROJECT_ID`)
- `FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL`
- `FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY`

Admin dashboard access is restricted to Firebase users with either a custom claim `{ admin: true }`
or an email listed in:

- `ADMIN_EMAIL_ALLOWLIST` (comma-separated)

Stripe donation creation enforces a $1.00 minimum and $5,000.00 maximum per gift. The webhook route
records Stripe event IDs and ignores duplicates before applying payment updates.

Stripe Connect payout onboarding uses the same `STRIPE_SECRET_KEY`. The mobile Activity screen calls:

- `POST /api/payouts/connect-account` to create or reuse a connected Express account and return a hosted onboarding link.
- `GET /api/payouts/status` to refresh `charges_enabled`, `payouts_enabled`, and requirements state into `users/{uid}`.

## Feature Status

- Dynamic route at `app/card/[slug]/page.tsx`
- Loads published card data from Firestore by `shareSlug`
- Displays uploaded image or video plus fundraising message
- Includes Stripe payment entry and webhook-backed payment persistence

## Deploying to Vercel

1. Import this repository into Vercel.
2. Set the project root directory to `apps/web`.
3. Add the `NEXT_PUBLIC_FIREBASE_*` environment variables.
4. Deploy and test a real public URL such as `/card/<share-slug>`.
5. Attach a custom domain before sharing links with donors.

## Notes

- Stripe payment flow now creates PaymentIntents and persists payment records from the webhook.
- For production sharing, use a branded custom domain rather than the default `vercel.app` hostname.
