# Firebase Security Rules (Cards)

This document defines Firestore and Cloud Storage security rules for card creation in the mobile MVP.

## Firestore Rules

Copy and paste the following rules into Firebase Console (Firestore > Rules):

```firestore
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Default: deny all
    match /{document=**} {
      allow read, write: if false;
    }

    // Users collection: owner read/write
    match /users/{uid} {
      allow read, write: if request.auth.uid == uid;
    }

    // Cards collection: owner write, public read (published cards)
    match /cards/{cardId} {
      allow create: if request.auth != null &&
                       request.auth.uid == request.resource.data.ownerUid &&
                       request.resource.data.message.size() > 0 &&
                       request.resource.data.status == 'draft';

      allow update: if request.auth != null &&
                       request.auth.uid == resource.data.ownerUid;

      allow read: if resource.data.status == 'active';
    }

    // CardSlugs collection: reserve slug on first write
    match /cardSlugs/{slug} {
      allow create: if request.auth != null &&
                       request.resource.data.cardId != null &&
                       request.resource.data.ownerUid == request.auth.uid;

      allow read: if true; // Allow checking slug existence
      allow write: if false; // No updates or deletes
    }
  }
}
```

### Rule Explanation

**cards/{cardId}**:
- `create`: Only authenticated users can create if ownerUid matches their auth ID and status is 'draft' and message is non-empty.
- `update`: Only owner can update their own cards.
- `read`: Anyone can read (for public sharing later; can add status check if needed).

**cardSlugs/{slug}**:
- `create`: Only authenticated users can reserve a slug; cardId and ownerUid must be set.
- `read`: Anyone can check if slug exists.
- `write`: No updates or deletes allowed (immutable).

## Cloud Storage Rules

Copy and paste the following rules into Firebase Console (Storage > Rules):

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Default: deny all
    match /{allPaths=**} {
      allow read, write: if false;
    }

    // User profile images: owner write
    match /users/{uid}/{filename} {
      allow write: if request.auth.uid == uid &&
                      filename.matches('profile(-[0-9]+)?\\.(jpg|jpeg|png|webp)') &&
                      request.resource.contentType.matches('image/.*');
      allow read: if true;
    }

    // Card media: owner write
    match /users/{uid}/cards/{cardId}/media.{mediaFile=**} {
      allow write: if request.auth.uid == uid &&
                      request.resource.contentType.matches('(image|video)/.*');
      allow read: if true;
    }
  }
}
```

### Rule Explanation

**users/{uid}/profile.jpg** and **users/{uid}/profile-{timestamp}.{jpg|jpeg|png|webp}**:
- Only uid can write their own profile photo (image mime type).
- Anyone can read (for public display later).

**users/{uid}/cards/{cardId}/media.{ext}**:
- Only uid can write to their own card media (image or video mime types).
- Anyone can read (for public sharing).

## Deployment Steps

1. Open Firebase Console → your project.
2. Go to Firestore → Rules tab.
3. Paste the Firestore rules above.
4. Click "Publish".
5. Go to Storage → Rules tab.
6. Paste the Storage rules above.
7. Click "Publish".

## Testing Rules (Optional)

After deployment, test with Firestore Emulator (local dev):

```bash
firebase emulators:start
```

## Future Improvements

- Add rate limiting to prevent slug spam.
- Add mediaSize validation in Storage rules.
- Add status-based read rules (e.g., read only published cards).
