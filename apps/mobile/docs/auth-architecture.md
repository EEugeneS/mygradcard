# Auth Architecture (Mobile MVP)

This document summarizes the authentication design used by the mobile app.

## Authentication Method

- Provider: Firebase Authentication
- Method: Email + password
- Session source: Firebase auth state listener

## Main Components

- `src/services/auth.ts`
  - Handles sign up, login, and logout calls to Firebase Auth.
  - Maps Firebase errors to user-friendly messages.

- `src/hooks/use-auth.ts`
  - Subscribes to auth state changes.
  - Exposes `user`, `loading`, `error`, and `logout`.

- `src/services/user.ts`
  - Manages Firestore profile document under `users/{uid}`.
  - Creates profile at signup and updates profile fields later.

## Auth and Profile Relationship

- Firebase Auth user and Firestore user profile are different records.
- Signup flow:
  1. Create Firebase Auth account.
  2. Create profile document in `users/{uid}`.
  3. Optionally update profile name fields.

Important constraint:

- Deleting `users/{uid}` in Firestore does not delete the Firebase Auth user.

## Route Gating Rules (Current MVP)

- Fundraising tab hosts sign in / sign up entry.
- Activity and Profile show guarded views when no active auth user.

## Error Handling Rules

- Service layer throws readable errors.
- Screen layer shows error text or alert to the user.
- Unknown failures use safe fallback messages.

## Out of Scope

- OAuth providers (Google/Apple production flow).
- Account deletion workflow.
- Multi-factor authentication.
