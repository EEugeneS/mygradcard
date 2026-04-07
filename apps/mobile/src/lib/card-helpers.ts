import type { Card, CardMediaType } from '@/types/card';

function getMediaExtension(uri: string, fallback: string): string {
  const cleanUri = uri.split('?')[0];
  const ext = cleanUri.split('.').pop()?.trim().toLowerCase();
  return ext || fallback;
}

export function buildCardMediaPath(params: {
  uid: string;
  cardId: string;
  mediaUri: string;
  mediaType: CardMediaType;
}): string {
  const extension = getMediaExtension(params.mediaUri, params.mediaType === 'video' ? 'mp4' : 'jpg');
  return `users/${params.uid}/cards/${params.cardId}/media.${extension}`;
}

export function formatCreatedTime(createdAt: any): string {
  if (!createdAt) {
    return 'Created recently';
  }

  const createdDate = createdAt?.toDate?.() ?? createdAt;
  if (!(createdDate instanceof Date)) {
    return 'Created recently';
  }

  const deltaMs = Math.max(Date.now() - createdDate.getTime(), 0);
  const deltaMinutes = Math.floor(deltaMs / 60000);

  if (deltaMinutes < 1) return 'Created just now';
  if (deltaMinutes < 60) return `Created ${deltaMinutes} min${deltaMinutes > 1 ? 's' : ''} ago`;

  const deltaHours = Math.floor(deltaMinutes / 60);
  if (deltaHours < 24) return `Created ${deltaHours} hr${deltaHours > 1 ? 's' : ''} ago`;

  const deltaDays = Math.floor(deltaHours / 24);
  return `Created ${deltaDays} day${deltaDays > 1 ? 's' : ''} ago`;
}

export function getCardTitle(card: Card): string {
  if (card.title.trim()) {
    return card.title.trim();
  }

  const message = card.message.trim();
  if (!message) {
    return 'Untitled card';
  }

  return message.length > 48 ? `${message.slice(0, 48)}...` : message;
}
