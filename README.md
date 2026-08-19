# MyGradCard

MyGradCard is a cross-platform fundraising product where users create a personalized graduation campaign card, share a unique public link, accept donations, and track campaign and payout activity.

[🌐 Visit MyGradCard](https://www.mygradcard.com)

> Portfolio project — payments should be configured with Stripe test credentials only. The repository deliberately does not include production credentials or a live donor link.

## Product screenshots

<p align="center">
  <!-- <img src="assets/screenshots/onboarding.png" alt="Five-step account onboarding flow" width="220" /> -->
  <img src="assets/screenshots/campaign-dashboard.png" alt="Campaign dashboard with sharing controls" height="500" />
  <img src="assets/screenshots/public-donation-flow.png" alt="Public donation amount selection flow" height="500" />
  <img src="assets/screenshots/activity-payouts.png" alt="Activity dashboard and payout details" height="500" />
</p>

## What it does

1. **Create** — sign up, add a profile image, and create a fundraising card with an image or video and message.
2. **Share** — publish the card and distribute a unique, mobile-friendly public URL through native or email sharing.
3. **Collect** — accept donations through Stripe PaymentIntents and persist verified webhook events.
4. **Track** — review campaign activity, earnings, referrals, payout details, and operational data in dedicated user and admin dashboards.

## Highlights

- Cross-platform mobile client built with **React Native, Expo, and TypeScript**.
- Public donor experience and protected operations dashboard built with **Next.js**.
- **Firebase Authentication, Firestore, and Cloud Storage** power authentication, campaign data, media uploads, and sharing.
- Firestore transactions reserve globally unique share slugs; a documented card lifecycle governs draft, active, paused, and archived states.
- **Stripe PaymentIntents**, idempotent webhook handling, and **Stripe Connect** onboarding support payments and payouts.
- Role-aware server routes and Firebase rules protect admin-only, payment, and payout data.
- Integration coverage for authentication, card creation, activity, profile, payment validation, and admin access; CI builds and lints the web app on pull requests.

## Architecture

```mermaid
flowchart LR
  M["Expo mobile app"] -->|"Firebase Auth / Firestore / Storage"| F["Firebase"]
  M -->|"share link"| W["Next.js public card site"]
  W -->|"create PaymentIntent"| S["Stripe"]
  S -->|"signed webhook"| W
  W -->|"verified payment & admin data"| F
  A["Protected admin dashboard"] --> W
```

## Technology

| Area | Tools |
| --- | --- |
| Mobile | React Native, Expo, Expo Router, TypeScript |
| Web | Next.js, React, TypeScript |
| Backend | Firebase Auth, Firestore, Cloud Storage, Firebase Admin |
| Payments | Stripe PaymentIntents, webhooks, Connect |
| Quality | Jest, Node test runner, ESLint, GitHub Actions |

## Repository layout

```text
apps/
├── mobile/  # campaign creation, sharing, activity, and profile experience
└── web/     # public card pages, payments, webhooks, and admin dashboard
```

## Local setup

### Prerequisites

- Node.js 20+
- A Firebase project configured for Auth, Firestore, and Storage
- Stripe **test-mode** keys and a webhook signing secret for payment testing

### Mobile app

```bash
cd apps/mobile
npm install
npx expo start
```

### Web app

```bash
cd apps/web
npm install
npm run dev
```

The web app exposes public cards at `/card/<share-slug>`. See the app-specific READMEs and `.env.example` for the expected environment variables. Do not commit real secret keys.

## Verification

```bash
# mobile
cd apps/mobile && npm test

# web
cd apps/web && npm test && npm run lint && npm run build
```

## Project scope

This repository is shared as a technical portfolio artifact. It demonstrates end-to-end product development across mobile UX, backend data modeling, payment workflows, security boundaries, and deployment-oriented testing. It is not presented as a production payment service.
