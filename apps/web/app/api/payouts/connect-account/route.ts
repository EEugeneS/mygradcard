import { NextRequest, NextResponse } from "next/server";

import { getAdminAuthClient } from "@/lib/firebase-admin";
import {
  getStripeClient,
  getUserStripeAccountId,
  mapStripeAccountStatus,
  saveStripePayoutStatus,
} from "@/lib/stripe-connect";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
};

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: corsHeaders,
  });
}

function normalizeReturnUrl(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return "";
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
      return "";
    }
    return parsed.toString();
  } catch {
    return "";
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  });
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization") || request.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Missing Authorization token." }, 401);
    }

    const decoded = await getAdminAuthClient().verifyIdToken(authHeader.slice(7).trim());
    const uid = decoded.uid;
    const email = typeof decoded.email === "string" ? decoded.email : undefined;
    const body = (await request.json().catch(() => ({}))) as {
      returnUrl?: string;
      refreshUrl?: string;
    };
    const returnUrl = normalizeReturnUrl(body.returnUrl);
    const refreshUrl = normalizeReturnUrl(body.refreshUrl) || returnUrl;

    if (!returnUrl || !refreshUrl) {
      return json({ error: "A valid returnUrl and refreshUrl are required." }, 400);
    }

    const stripe = getStripeClient();
    let stripeAccountId = await getUserStripeAccountId(uid);

    if (!stripeAccountId) {
      const account = await stripe.accounts.create({
        type: "express",
        country: "US",
        email,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        metadata: {
          firebaseUid: uid,
        },
      });

      stripeAccountId = account.id;
      await saveStripePayoutStatus(uid, mapStripeAccountStatus(account));
    } else {
      const account = await stripe.accounts.retrieve(stripeAccountId);
      await saveStripePayoutStatus(uid, mapStripeAccountStatus(account));
    }

    const accountLink = await stripe.accountLinks.create({
      account: stripeAccountId,
      refresh_url: refreshUrl,
      return_url: returnUrl,
      type: "account_onboarding",
    });

    return json({
      url: accountLink.url,
      stripeAccountId,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to start Stripe onboarding.";
    return json({ error: message }, 500);
  }
}
