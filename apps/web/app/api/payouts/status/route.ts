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
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
};

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: corsHeaders,
  });
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  });
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization") || request.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Missing Authorization token." }, 401);
    }

    const decoded = await getAdminAuthClient().verifyIdToken(authHeader.slice(7).trim());
    const stripeAccountId = await getUserStripeAccountId(decoded.uid);

    if (!stripeAccountId) {
      return json({
        connected: false,
        payoutsEnabled: false,
        chargesEnabled: false,
        detailsSubmitted: false,
        requirementsCurrentlyDue: [],
        requirementsEventuallyDue: [],
      });
    }

    const stripe = getStripeClient();
    const account = await stripe.accounts.retrieve(stripeAccountId);
    const status = mapStripeAccountStatus(account);
    await saveStripePayoutStatus(decoded.uid, status);

    return json({
      connected: true,
      stripeAccountId: status.stripeAccountId,
      payoutsEnabled: status.stripePayoutsEnabled,
      chargesEnabled: status.stripeChargesEnabled,
      detailsSubmitted: status.stripeDetailsSubmitted,
      requirementsCurrentlyDue: status.stripeRequirementsCurrentlyDue,
      requirementsEventuallyDue: status.stripeRequirementsEventuallyDue,
      updatedAt: status.stripeAccountUpdatedAt,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load Stripe payout status.";
    return json({ error: message }, 500);
  }
}
