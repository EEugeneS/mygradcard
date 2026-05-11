import { NextResponse } from "next/server";

import { getAdminDb } from "@/lib/firebase-admin";
import type { PublicCard } from "@/lib/card";

const CARDS_COLLECTION = "cards";
const USERS_COLLECTION = "users";

function readString(data: Record<string, unknown>, key: string): string {
  const value = data[key];
  return typeof value === "string" ? value : "";
}

function readNumber(data: Record<string, unknown>, key: string): number {
  const value = data[key];
  return typeof value === "number" ? value : 0;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const trimmed = decodeURIComponent(slug || "").trim();

  if (!trimmed) {
    return NextResponse.json({ error: "Missing card slug." }, { status: 400 });
  }

  try {
    const db = getAdminDb();
    const snapshot = await db
      .collection(CARDS_COLLECTION)
      .where("shareSlug", "==", trimmed)
      .where("status", "==", "active")
      .limit(1)
      .get();

    if (snapshot.empty) {
      return NextResponse.json({ error: "Card not found." }, { status: 404 });
    }

    const cardDoc = snapshot.docs[0];
    const cardData = cardDoc.data() as Record<string, unknown>;
    const ownerUid = readString(cardData, "ownerUid");

    let ownerName = readString(cardData, "ownerName");
    let ownerPhotoUrl = readString(cardData, "ownerPhotoUrl");
    let ownerSchool = "";

    if (ownerUid) {
      const userDoc = await db.collection(USERS_COLLECTION).doc(ownerUid).get();
      if (userDoc.exists) {
        const userData = userDoc.data() as Record<string, unknown>;
        ownerName = readString(userData, "name") || ownerName;
        ownerPhotoUrl = readString(userData, "photoUrl") || ownerPhotoUrl;
        ownerSchool = readString(userData, "school");
      }
    }

    const card: PublicCard = {
      id: cardDoc.id,
      ownerUid,
      ownerName,
      ownerPhotoUrl,
      ownerSchool,
      title: readString(cardData, "title"),
      message: readString(cardData, "message"),
      mediaType: cardData.mediaType === "video" ? "video" : "image",
      mediaUrl: readString(cardData, "mediaUrl"),
      status: "active",
      shareSlug: readString(cardData, "shareSlug"),
      shareCount: readNumber(cardData, "shareCount"),
      messageShareCount: readNumber(cardData, "messageShareCount"),
      emailShareCount: readNumber(cardData, "emailShareCount"),
    };

    return NextResponse.json({ card });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load card.";
    console.error(`[GET /api/cards/${trimmed}]`, message);
    return NextResponse.json({ error: "Unable to load card." }, { status: 500 });
  }
}
