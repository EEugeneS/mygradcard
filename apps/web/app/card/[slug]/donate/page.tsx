"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";

import PublicCardShell from "../public-card-shell";
import StripePaymentForm from "./stripe-payment-form";

const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = stripePublishableKey ? loadStripe(stripePublishableKey) : null;

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export default function DonatePage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawSlug = typeof params?.slug === "string" ? params.slug : "";
  const slug = useMemo(() => decodeURIComponent(rawSlug), [rawSlug]);
  const affiliateCode = useMemo(() => {
    const raw = searchParams.get("aff") || "";
    return raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
  }, [searchParams]);
  const amount = useMemo(() => Number(searchParams.get("amount") || ""), [searchParams]);
  const initialDonorName = useMemo(() => searchParams.get("donorName") || "", [searchParams]);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  function buildChangeAmountHref(cardholderName = "") {
    const query = new URLSearchParams();
    if (Number.isFinite(amount) && amount > 0) {
      query.set("amount", amount.toFixed(2));
    }
    if (cardholderName.trim()) {
      query.set("donorName", cardholderName.trim());
    }
    if (affiliateCode) {
      query.set("aff", affiliateCode);
    }

    const queryText = query.toString();
    return `/card/${slug}${queryText ? `?${queryText}` : ""}`;
  }

  function handlePaymentSuccess(message: string, paymentIntentId: string | null, cardholderName: string) {
    const query = new URLSearchParams();
    query.set("message", message);
    if (cardholderName.trim()) {
      query.set("donorName", cardholderName.trim());
    }
    if (Number.isFinite(amount) && amount > 0) {
      query.set("amount", amount.toFixed(2));
    }
    if (paymentIntentId) {
      query.set("paymentIntentId", paymentIntentId);
    }

    router.replace(`/card/${slug}/success?${query.toString()}`);
  }

  function handlePaymentFailure(message: string) {
    const query = new URLSearchParams();
    query.set("message", message);
    router.replace(`/card/${slug}/failure?${query.toString()}`);
  }

  return (
    <PublicCardShell
      slug={slug}
      hideDefaultCardContent
      removeOuterFrame
      renderReady={(card) => (
        <div className="min-h-screen px-4 py-6" style={{ backgroundColor: "var(--background)" }}>
          <header className="mx-auto flex w-full max-w-md items-center justify-center gap-2 text-white">
            {card.ownerPhotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={card.ownerPhotoUrl}
                alt={card.ownerName || "Card owner"}
                className="h-8 w-8 rounded-full object-cover ring-2 ring-white/65"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-xs font-bold text-white ring-2 ring-white/65">
                {(card.ownerName || "U").slice(0, 1).toUpperCase()}
              </div>
            )}
            <p className="text-sm font-semibold tracking-wide">{card.ownerName || "Graduate"}&apos;s Grad Card</p>
          </header>

          <div className="mx-auto flex w-full max-w-md flex-col gap-5 pt-7">
            <button
              type="button"
              onClick={() => router.push(buildChangeAmountHref(initialDonorName))}
              className="inline-flex self-start items-center gap-2 text-[16px] font-extrabold text-white transition hover:text-white/80"
            >
              ← Change Amount
            </button>

            <div className="rounded-[20px] bg-white px-6 py-7 text-center text-slate-950 shadow-sm">
              <p className="text-[14px] font-medium text-slate-600 sm:text-[15px]">Sending a gift to</p>
              <p className="mt-2 text-[24px] font-extrabold leading-tight sm:text-[26px]">
                {card.ownerName || "Graduate"}
              </p>
              <p className="mt-5 text-[48px] font-black leading-none tracking-tight sm:text-[52px]">
                {Number.isFinite(amount) && amount > 0 ? formatUsd(amount) : "--"}
              </p>
            </div>

            {paymentError ? <p className="text-sm text-red-700">{paymentError}</p> : null}

            {!Number.isFinite(amount) || amount <= 0 ? (
              <div className="rounded-xl bg-white p-4 text-sm text-zinc-700 shadow-sm ring-1 ring-zinc-200">
                Please choose a valid amount first.
              </div>
            ) : null}

            {stripePromise && Number.isFinite(amount) && amount > 0 ? (
              <Elements
                stripe={stripePromise}
                options={{
                  appearance: {
                    theme: "stripe",
                  },
                }}
              >
                <StripePaymentForm
                  cardId={card.id}
                  affiliateCode={affiliateCode}
                  donorName={initialDonorName.trim()}
                  amount={amount}
                  onSuccess={(message: string, paymentIntentId: string | null, cardholderName: string) =>
                    handlePaymentSuccess(message, paymentIntentId, cardholderName)
                  }
                  onFailure={handlePaymentFailure}
                />
              </Elements>
            ) : null}

            {!stripePromise ? <p className="mt-4 text-sm text-red-700">Stripe publishable key is missing.</p> : null}
          </div>
        </div>
      )}
    />
  );
}
