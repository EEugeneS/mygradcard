# web-platform (MVP)

A platform that allows users to create personalized announcement-style cards, share them via a unique link, and collect payments.

---

## Tech Stack

* Mobile: React Native (Expo)
* Web: Next.js
* Backend: Firebase (Auth, Firestore, Storage)
* Payments: Stripe
* CI/CD: GitHub Actions

---

## ✨ Features (MVP)

* 🔐 User authentication (email & password)
* 👤 User profile (name, school, photo)
* 🖼️ Card creation (image/video + message)
* 🔗 Shareable card link
* 🌐 Public card page (mobile-friendly)
* 💳 Payment via Stripe
* 📊 User dashboard (earnings & activity)
* 🛠️ Admin dashboard (basic data view)

---

## 📁 Project Structure

```
project-root/
├── apps/
│   ├── mobile/        # React Native (Expo) app
│   └── web/           # Next.js public pages
├── .github/
│   └── workflows/     # GitHub Actions CI
├── README.md
├── package.json
```

---

## Getting Started

### 1. Clone repo

```
git clone https://github.com/kjbherlkgjzd/web-platform.git
cd web-platform
```

### 2. Install dependencies

```
npm install
```

---

### 📱 Run Mobile App (Expo)

```
cd apps/mobile
npx expo start
```

* Press `i` to run iOS Simulator (Mac only)

---

### 🌐 Run Web App (Next.js)

```
cd apps/web
npm install
npm run dev
```

---

## 🔐 Environment Variables

Create a `.env` file in root or respective apps:

```
# Firebase
FIREBASE_API_KEY=
FIREBASE_AUTH_DOMAIN=
FIREBASE_PROJECT_ID=

# Stripe
STRIPE_PUBLIC_KEY=
```

---

## ⚙️ Scripts

```
npm run lint
npm test
```

---

## 🌿 Branch Strategy

* `main` → production
* `feature/*` → feature development

Example:

```
feature/auth
feature/card-create
feature/payment
```

---

## 🔁 CI (GitHub Actions)

* Runs on pull request to `main`
* Checks:

  * Install dependencies
  * Lint
  * Tests (if present)
  * Build web app

---

## 📌 MVP Scope

Core flow:

```
Signup → Create Card → Share Link → Receive Payment → View Dashboard
```

---

## 📄 License

MIT (or TBD)
