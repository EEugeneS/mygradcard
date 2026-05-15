import type { Metadata } from "next";

import { getAdminDb } from "@/lib/firebase-admin";

type Props = {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
};

const CARDS_COLLECTION = "cards";
const USERS_COLLECTION = "users";
const PREVIEW_IMAGE_VERSION = "profile-photo-only-v4";

function readString(data: Record<string, unknown> | undefined, key: string): string {
  const value = data?.[key];
  return typeof value === "string" ? value : "";
}

function getBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_WEB_URL;
  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return "http://localhost:3000";
}

function hashString(value: string): string {
  let hash = 5381;

  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 33) ^ value.charCodeAt(i);
  }

  return (hash >>> 0).toString(36);
}

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { slug } = await params;
  const trimmed = decodeURIComponent(slug || "").trim();
  const fallbackTitle = "Graduation Fundraising Card";
  const fallbackDescription = "Open this graduation card and send support.";

  if (!trimmed) {
    return {
      title: fallbackTitle,
      description: fallbackDescription,
    };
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
      return {
        title: fallbackTitle,
        description: fallbackDescription,
      };
    }

    const cardData = snapshot.docs[0].data() as Record<string, unknown>;
    const ownerUid = readString(cardData, "ownerUid");
    let ownerName = readString(cardData, "ownerName");
    let ownerPhotoUrl = readString(cardData, "ownerPhotoUrl");
    let ownerSchool = "";

    if (ownerUid) {
      const userDoc = await db.collection(USERS_COLLECTION).doc(ownerUid).get();
      if (userDoc.exists) {
        const userData = userDoc.data() as Record<string, unknown> | undefined;
        ownerName = readString(userData, "name") || ownerName;
        ownerPhotoUrl = readString(userData, "photoUrl") || ownerPhotoUrl;
        ownerSchool = readString(userData, "school");
      }
    }

    const title = ownerName
      ? `${ownerName} invites you to view their graduation card and celebrate their graduation`
      : fallbackTitle;
    const description = ownerSchool
      ? `Hey! I'm graduating from ${ownerSchool}! Take a look at my graduation card here and help me celebrate graduation. Please help by sharing this link too. Thank you so much for your support all these years!`
      : fallbackDescription;
    const baseUrl = getBaseUrl();
    const pageUrl = `${baseUrl}/card/${encodeURIComponent(trimmed)}`;
    const imageVersion = hashString(`${PREVIEW_IMAGE_VERSION}:${ownerPhotoUrl || `${ownerName}:${ownerSchool}`}`);
    const previewImageUrl = `${baseUrl}/api/og/card/${encodeURIComponent(trimmed)}?v=${imageVersion}`;
    const images = [
      {
        url: previewImageUrl,
        width: 1200,
        height: 630,
        alt: title,
      },
    ];

    return {
      title,
      description,
      alternates: {
        canonical: pageUrl,
      },
      openGraph: {
        title,
        description,
        url: pageUrl,
        type: "website",
        images,
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [previewImageUrl],
      },
    };
  } catch {
    return {
      title: fallbackTitle,
      description: fallbackDescription,
    };
  }
}

export default function CardSlugLayout({ children }: Props) {
  return children;
}
