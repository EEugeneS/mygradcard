import { collection, getDocs, limit, query, where } from "firebase/firestore";

import { db } from "@/lib/firebase";

export type PublicCardMediaType = "image" | "video";

export interface PublicCard {
  id: string;
  title: string;
  message: string;
  mediaType: PublicCardMediaType;
  mediaUrl: string;
  status: "draft" | "active";
  shareSlug: string;
}

const CARDS_COLLECTION = "cards";

function toPublicCard(doc: Record<string, unknown>, id: string): PublicCard {
  return {
    id,
    title: typeof doc.title === "string" ? doc.title : "",
    message: typeof doc.message === "string" ? doc.message : "",
    mediaType: doc.mediaType === "video" ? "video" : "image",
    mediaUrl: typeof doc.mediaUrl === "string" ? doc.mediaUrl : "",
    status: doc.status === "active" || doc.status === "published" ? "active" : "draft",
    shareSlug: typeof doc.shareSlug === "string" ? doc.shareSlug : "",
  };
}

export async function getPublicCardBySlug(slug: string): Promise<PublicCard | null> {
  const trimmed = slug.trim();
  if (!trimmed) {
    return null;
  }

  const cardsRef = collection(db, CARDS_COLLECTION);
  const cardsQuery = query(cardsRef, where("shareSlug", "==", trimmed), limit(1));
  const snapshots = await getDocs(cardsQuery);

  if (snapshots.empty) {
    return null;
  }

  const snapshot = snapshots.docs[0];
  const card = toPublicCard(snapshot.data(), snapshot.id);

  if (card.status !== "active") {
    return null;
  }

  return card;
}