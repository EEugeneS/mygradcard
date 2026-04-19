# Card Schema and Lifecycle

This document defines the Firestore schema and state lifecycle for card creation in the mobile MVP.

## Collections

### 1) cards

Document path:

`cards/{cardId}`

Required fields:

- `ownerUid: string`
- `message: string`
- `mediaUrl: string`
- `mediaType: 'image' | 'video'`
- `mediaPath: string`
- `shareSlug: string`
- `status: 'draft' | 'active' | 'paused' | 'archived'`
- `createdAt: Timestamp`
- `updatedAt: Timestamp`

Optional fields:

- `title: string` (optional in MVP)
- `publishedAt: Timestamp | null`

Field notes:

- `mediaUrl` is for UI rendering.
- `mediaPath` is for storage maintenance (replace/delete).
- `shareSlug` must be globally unique.

### 2) cardSlugs

Document path:

`cardSlugs/{slug}`

Fields:

- `cardId: string`
- `ownerUid: string`
- `createdAt: Timestamp`

Purpose:

- Global slug reservation to avoid collisions across cards.

## Slug Reservation Strategy

1. Generate candidate slug (example: 8 chars from base36 alphabet).
2. Run Firestore transaction:
- Read `cardSlugs/{slug}`.
- If exists, abort and retry with a new slug.
- If not exists, write `cardSlugs/{slug}` with `cardId`, `ownerUid`, `createdAt`.
3. Retry up to 5 times on collision.
4. If all retries fail, return an explicit collision error and ask user to retry publish.
5. Only after reservation succeeds, write slug into `cards/{cardId}.shareSlug`.

Implementation rule:

- Never write `cards.shareSlug` without first reserving `cardSlugs/{slug}`.

## Lifecycle Transitions

States:

- `draft`
- `active`
- `paused`
- `archived`

Allowed transitions:

- `draft -> active`
- `active -> paused`
- `paused -> active`
- `active -> archived`
- `paused -> archived`
- `archived -> paused`

Disallowed transitions in MVP:

- Any transition not listed above

Publish preconditions:

- `message` is non-empty.
- `mediaUrl` is non-empty.
- `mediaPath` is non-empty.
- `mediaType` is valid.
- slug reservation completed successfully.

Publish write set:

- `status = 'active'`
- `publishedAt = serverTimestamp()`
- `updatedAt = serverTimestamp()`

## Minimal Validation Rules (Service Layer)

- Draft creation requires `ownerUid` and `message`.
- Media attach requires `cardId`, `mediaType`, `mediaUrl`, `mediaPath`.
- Publish requires `cardId` and reserved `shareSlug`.

## Out of Scope for This Phase

- Web share page rendering.
- Donations and Stripe hooks.
- Hard-delete policy based on payment history.
