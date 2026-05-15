import Stripe from "stripe";

import { getAdminDb } from "@/lib/firebase-admin";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const USERS_COLLECTION = "users";

export type StripePayoutStatus = {
  stripeAccountId: string;
  stripeAccountType: string;
  stripeChargesEnabled: boolean;
  stripePayoutsEnabled: boolean;
  stripeDetailsSubmitted: boolean;
  stripeRequirementsCurrentlyDue: string[];
  stripeRequirementsEventuallyDue: string[];
  stripeAccountUpdatedAt: string;
};

export function getStripeClient() {
  if (!stripeSecretKey) {
    throw new Error("Missing STRIPE_SECRET_KEY.");
  }

  return new Stripe(stripeSecretKey);
}

export function mapStripeAccountStatus(account: Stripe.Account): StripePayoutStatus {
  return {
    stripeAccountId: account.id,
    stripeAccountType: typeof account.type === "string" ? account.type : "",
    stripeChargesEnabled: !!account.charges_enabled,
    stripePayoutsEnabled: !!account.payouts_enabled,
    stripeDetailsSubmitted: !!account.details_submitted,
    stripeRequirementsCurrentlyDue: account.requirements?.currently_due ?? [],
    stripeRequirementsEventuallyDue: account.requirements?.eventually_due ?? [],
    stripeAccountUpdatedAt: new Date().toISOString(),
  };
}

export async function saveStripePayoutStatus(uid: string, status: StripePayoutStatus) {
  await getAdminDb().collection(USERS_COLLECTION).doc(uid).set(status, { merge: true });
}

export async function getUserStripeAccountId(uid: string): Promise<string> {
  const userDoc = await getAdminDb().collection(USERS_COLLECTION).doc(uid).get();
  const data = userDoc.data() as Record<string, unknown> | undefined;
  return typeof data?.stripeAccountId === "string" ? data.stripeAccountId : "";
}
