"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";

import { getPublicCardBySlug, type PublicCard } from "@/lib/card";
import StripePaymentForm from "./stripe-payment-form";

type ViewState = "loading" | "ready" | "not-found" | "error";

type PaymentStage = "details" | "initializing" | "payment" | "complete";

const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = stripePublishableKey ? loadStripe(stripePublishableKey) : null;

export default function PublicCardPage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const rawSlug = typeof params?.slug === "string" ? params.slug : "";
  const slug = useMemo(() => decodeURIComponent(rawSlug), [rawSlug]);
  const affiliateCode = useMemo(() => {
    const raw = searchParams.get("aff") || "";
    return raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
  }, [searchParams]);

  const [state, setState] = useState<ViewState>("loading");
  const [card, setCard] = useState<PublicCard | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [donorName, setDonorName] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentStage, setPaymentStage] = useState<PaymentStage>("details");
  const [isInitializingPayment, setIsInitializingPayment] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [paymentIntentId, setPaymentIntentId] = useState<string | null>(null);
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadCard() {
      if (!slug.trim()) {
        if (active) {
          setState("not-found");
        }
        return;
      }

      try {
        setState("loading");
        setErrorMessage(null);
        const found = await getPublicCardBySlug(slug);

        if (!active) {
          return;
        }

        if (!found) {
          setCard(null);
          setState("not-found");
          return;
        }

        setCard(found);
        setState("ready");
      } catch (error) {
        if (active) {
          setCard(null);
          setErrorMessage(
            error instanceof Error ? error.message : "Please try again in a moment."
          );
          setState("error");
        }
      }
    }

    void loadCard();
    return () => {
      active = false;
    };
  }, [slug]);

  async function onSubmitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = donorName.trim();
    const amount = Number(amountInput);
    const cardId = card?.id;

    if (!trimmedName) {
      setPaymentError("Please enter your name.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setPaymentError("Please enter a valid amount greater than 0.");
      return;
    }

    if (!cardId) {
      setPaymentError("Card is not ready yet. Please reload the page.");
      return;
    }

    if (!stripePublishableKey) {
      setPaymentError("Stripe is not configured for this environment.");
      return;
    }

    try {
      setPaymentError(null);
      setIsInitializingPayment(true);
      setPaymentNotice(null);

      const response = await fetch("/api/payments/create-intent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          cardId,
          donorName: trimmedName,
          affiliateCode,
          amount,
        }),
      });

      const payload = (await response.json()) as {
        clientSecret?: string;
        paymentIntentId?: string;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error || "Unable to start payment right now. Please try again.");
      }

      if (!payload.clientSecret) {
        throw new Error("Missing Stripe client secret.");
      }

      setClientSecret(payload.clientSecret);
      setPaymentIntentId(payload.paymentIntentId || null);
      setIsInitializingPayment(false);
      setPaymentStage("payment");
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : "Unable to start payment right now.");
      setIsInitializingPayment(false);
      setPaymentStage("details");
    }
  }

  function resetPaymentFlow() {
    setClientSecret(null);
    setPaymentIntentId(null);
    setPaymentNotice(null);
    setPaymentError(null);
    setIsInitializingPayment(false);
    setPaymentStage("details");
  }

  function handlePaymentSuccess(message: string) {
    setPaymentNotice(message);
    setPaymentError(null);
    setPaymentStage("complete");
  }

  function handlePaymentFailure(message: string) {
    setPaymentNotice(null);
    setPaymentError(message);
    setPaymentStage("payment");
  }

  return (
    <main className="min-h-screen bg-zinc-100 px-4 py-6">
      <div className="mx-auto w-full max-w-md max-h-screen overflow-y-auto rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        {state === "loading" ? (
          <p className="text-sm text-zinc-500">Loading card...</p>
        ) : null}

        {state === "not-found" ? (
          <div className="space-y-2">
            <h1 className="text-xl font-semibold text-zinc-900">Card not found</h1>
            <p className="text-sm text-zinc-600">
              This shared link may be invalid or no longer available.
            </p>
          </div>
        ) : null}

        {state === "error" ? (
          <div className="space-y-2">
            <h1 className="text-xl font-semibold text-zinc-900">Unable to load card</h1>
            <p className="text-sm text-zinc-600">
              {errorMessage || "Please try again in a moment."}
            </p>
          </div>
        ) : null}

        {state === "ready" && card ? (
          <article className="space-y-5">
            {card.mediaUrl ? (
              card.mediaType === "video" ? (
                <video
                  src={card.mediaUrl}
                  controls
                  className="h-auto w-full rounded-xl bg-black"
                  playsInline
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={card.mediaUrl}
                  alt={card.title || "Shared fundraising media"}
                  className="h-auto w-full rounded-xl object-cover"
                />
              )
            ) : (
              <div className="flex h-44 items-center justify-center rounded-xl bg-zinc-100 text-sm text-zinc-500">
                No media uploaded
              </div>
            )}

            {card.title ? (
              <h1 className="text-2xl font-bold leading-tight text-zinc-900">{card.title}</h1>
            ) : null}

            <p className="whitespace-pre-wrap text-base leading-7 text-zinc-700">{card.message}</p>

            <div className="rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-100">
              <p className="text-sm font-medium text-emerald-900">Support this fundraiser</p>
              <p className="mt-1 text-sm leading-6 text-emerald-800/80">
                Fill in your name and amount, then continue to Stripe’s secure payment form.
              </p>
              {affiliateCode ? (
                <p className="mt-2 text-xs font-medium uppercase tracking-wide text-emerald-900/80">
                  Referred by partner: {affiliateCode}
                </p>
              ) : null}

              {paymentStage === "details" ? (
                <form className="mt-4 space-y-3" onSubmit={onSubmitPayment}>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium uppercase tracking-wide text-emerald-900/90">
                      Donor name
                    </span>
                    <input
                      type="text"
                      value={donorName}
                      onChange={(event) => {
                        setDonorName(event.target.value);
                      }}
                      placeholder="Your name"
                      className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none ring-emerald-300 placeholder:text-zinc-400 focus:ring"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium uppercase tracking-wide text-emerald-900/90">
                      Amount (USD)
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="1"
                      step="0.01"
                      value={amountInput}
                      onChange={(event) => {
                        setAmountInput(event.target.value);
                      }}
                      placeholder="20"
                      className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none ring-emerald-300 placeholder:text-zinc-400 focus:ring"
                    />
                  </label>

                  {paymentError ? <p className="text-sm text-red-700">{paymentError}</p> : null}

                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center rounded-full bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isInitializingPayment}
                  >
                      {isInitializingPayment ? "Opening secure payment..." : "Pay"}
                  </button>
                </form>
              ) : null}

                {isInitializingPayment ? (
                <p className="mt-4 text-sm text-emerald-900">Preparing Stripe payment form...</p>
              ) : null}

              {paymentStage === "payment" && clientSecret ? (
                stripePromise ? (
                  <Elements
                    stripe={stripePromise}
                    options={{
                      clientSecret,
                      appearance: {
                        theme: "stripe",
                      },
                    }}
                  >
                    <StripePaymentForm
                      donorName={donorName.trim()}
                      amount={Number(amountInput)}
                      onBack={resetPaymentFlow}
                      onSuccess={handlePaymentSuccess}
                      onFailure={handlePaymentFailure}
                    />
                  </Elements>
                ) : (
                  <p className="mt-4 text-sm text-red-700">Stripe publishable key is missing.</p>
                )
              ) : null}

              {paymentStage === "complete" ? (
                <div className="mt-4 space-y-3 rounded-xl bg-white p-4 ring-1 ring-emerald-100">
                  <p className="text-sm font-medium text-emerald-900">Payment status</p>
                  <p className="text-sm text-emerald-800">{paymentNotice}</p>
                  {paymentIntentId ? (
                    <p className="text-xs text-zinc-500">Reference: {paymentIntentId}</p>
                  ) : null}
                  <button
                    type="button"
                    onClick={resetPaymentFlow}
                    className="inline-flex w-full items-center justify-center rounded-full border border-emerald-200 px-5 py-3 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-50"
                  >
                    Return to card
                  </button>
                </div>
              ) : null}
            </div>
          </article>
        ) : null}
      </div>
    </main>
  );
}
