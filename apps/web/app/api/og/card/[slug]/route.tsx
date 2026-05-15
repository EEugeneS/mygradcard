import { ImageResponse } from "next/og";
import sharp from "sharp";

import { getAdminDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";

const CARDS_COLLECTION = "cards";
const USERS_COLLECTION = "users";
const size = {
  width: 1200,
  height: 630,
};
const AVATAR_SIZE = 420;

function readString(data: Record<string, unknown> | undefined, key: string): string {
  const value = data?.[key];
  return typeof value === "string" ? value : "";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "G";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 1).toUpperCase();
  }

  return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase();
}

async function getPreviewPhotoDataUrl(photoUrl: string): Promise<string> {
  if (!photoUrl) {
    return "";
  }

  try {
    const response = await fetch(photoUrl);
    if (!response.ok) {
      return "";
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    const normalized = await sharp(buffer)
      .rotate()
      .resize(AVATAR_SIZE, AVATAR_SIZE, {
        fit: "cover",
        position: "attention",
      })
      .jpeg({ quality: 90 })
      .toBuffer();

    return `data:image/jpeg;base64,${normalized.toString("base64")}`;
  } catch (error) {
    console.error("[GET /api/og/card/[slug]] photo", error instanceof Error ? error.message : error);
    return "";
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const trimmed = decodeURIComponent(slug || "").trim();
  let ownerName = "Graduate";
  let ownerPhotoUrl = "";

  if (trimmed) {
    try {
      const db = getAdminDb();
      const snapshot = await db
        .collection(CARDS_COLLECTION)
        .where("shareSlug", "==", trimmed)
        .where("status", "==", "active")
        .limit(1)
        .get();

      if (!snapshot.empty) {
        const cardData = snapshot.docs[0].data() as Record<string, unknown>;
        const ownerUid = readString(cardData, "ownerUid");
        ownerName = readString(cardData, "ownerName") || ownerName;
        ownerPhotoUrl = readString(cardData, "ownerPhotoUrl");

        if (ownerUid) {
          const userDoc = await db.collection(USERS_COLLECTION).doc(ownerUid).get();
          if (userDoc.exists) {
            const userData = userDoc.data() as Record<string, unknown> | undefined;
            ownerName = readString(userData, "name") || ownerName;
            ownerPhotoUrl = readString(userData, "photoUrl") || ownerPhotoUrl;
          }
        }
      }
    } catch (error) {
      console.error("[GET /api/og/card/[slug]]", error instanceof Error ? error.message : error);
    }
  }

  const previewPhotoUrl = await getPreviewPhotoDataUrl(ownerPhotoUrl);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #eef2ff 0%, #fdf2f8 52%, #fff7ed 100%)",
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        {previewPhotoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewPhotoUrl}
            alt=""
            width={AVATAR_SIZE}
            height={AVATAR_SIZE}
            style={{
              width: AVATAR_SIZE,
              height: AVATAR_SIZE,
              borderRadius: AVATAR_SIZE / 2,
              objectFit: "cover",
              border: "18px solid rgba(255,255,255,0.88)",
              boxShadow: "0 28px 78px rgba(79, 70, 229, 0.24)",
            }}
          />
        ) : (
          <div
            style={{
              display: "flex",
              width: AVATAR_SIZE,
              height: AVATAR_SIZE,
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              borderRadius: AVATAR_SIZE / 2,
              background: "linear-gradient(135deg, #4f46e5, #db2777)",
              color: "#ffffff",
              fontSize: 140,
              fontWeight: 900,
              border: "18px solid rgba(255,255,255,0.88)",
              boxShadow: "0 28px 78px rgba(79, 70, 229, 0.24)",
            }}
          >
            {getInitials(ownerName)}
          </div>
        )}
      </div>
    ),
    size
  );
}
