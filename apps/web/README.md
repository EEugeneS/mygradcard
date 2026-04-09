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

## Feature Status

- Dynamic route at `app/card/[slug]/page.tsx`
- Loads published card data from Firestore by `shareSlug`
- Displays uploaded image or video plus fundraising message
- Includes a placeholder `Donate` button for upcoming Stripe work

## Deploying to Vercel

1. Import this repository into Vercel.
2. Set the project root directory to `apps/web`.
3. Add the `NEXT_PUBLIC_FIREBASE_*` environment variables.
4. Deploy and test a real public URL such as `/card/<share-slug>`.
5. Attach a custom domain before sharing links with donors.

## Notes

- Stripe payment flow is not connected yet.
- For production sharing, use a branded custom domain rather than the default `vercel.app` hostname.
