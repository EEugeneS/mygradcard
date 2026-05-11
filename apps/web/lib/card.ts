export type PublicCardMediaType = "image" | "video";

export interface PublicCard {
  id: string;
  ownerUid: string;
  ownerName: string;
  ownerPhotoUrl: string;
  ownerSchool: string;
  title: string;
  message: string;
  mediaType: PublicCardMediaType;
  mediaUrl: string;
  status: "draft" | "active";
  shareSlug: string;
  shareCount: number;
  messageShareCount: number;
  emailShareCount: number;
}

export async function getPublicCardBySlug(slug: string): Promise<PublicCard | null> {
  const trimmed = slug.trim();
  if (!trimmed) {
    return null;
  }

  const response = await fetch(`/api/cards/${encodeURIComponent(trimmed)}`, {
    cache: "no-store",
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error || "Unable to load card.");
  }

  const payload = (await response.json()) as { card: PublicCard };
  return payload.card;
}
