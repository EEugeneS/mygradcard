"use client";

import { useState } from "react";
import {
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";

type StripePaymentFormProps = {
  cardId: string;
  affiliateCode: string;
  donorName: string;
  amount: number;
  onSuccess: (message: string, paymentIntentId: string | null, cardholderName: string) => void;
  onFailure: (message: string) => void;
};

export default function StripePaymentForm({
  cardId,
  affiliateCode,
  donorName,
  amount,
  onSuccess,
  onFailure,
}: StripePaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [cardholderName, setCardholderName] = useState(donorName || "");

  const formattedAmount = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);

  const sendLabel = `Send ${formattedAmount} Gift`;

  async function onConfirmPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!stripe || !elements) {
      const message = "Stripe is not ready yet. Please try again in a moment.";
      setLocalError(message);
      onFailure(message);
      return;
    }

    setSubmitting(true);
    setLocalError(null);

    try {
      // First create a PaymentIntent via backend
      const res = await fetch("/api/payments/create-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cardId, donorName: cardholderName || donorName, affiliateCode, amount }),
      });

      const json = await res.json();
      if (!res.ok) {
        const message = json?.error || "Unable to create payment intent.";
        setLocalError(message);
        onFailure(message);
        setSubmitting(false);
        return;
      }

      const clientSecret = json?.clientSecret;
      if (!clientSecret) {
        const message = "Payment service did not return a clientSecret.";
        setLocalError(message);
        onFailure(message);
        setSubmitting(false);
        return;
      }

      const cardElement = elements?.getElement(CardNumberElement);
      if (!cardElement) {
        const message = "Card input is not ready.";
        setLocalError(message);
        onFailure(message);
        setSubmitting(false);
        return;
      }

      const result = await stripe!.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: { name: cardholderName || donorName || undefined },
        },
      });

      if (result.error) {
        const message = result.error.message || "Payment could not be completed.";
        setLocalError(message);
        onFailure(message);
        setSubmitting(false);
        return;
      }

      const paymentIntentId = result.paymentIntent?.id || null;
      if (result.paymentIntent?.status === "succeeded") {
        onSuccess("Payment submitted successfully.", paymentIntentId, cardholderName);
      } else if (result.paymentIntent?.status === "processing") {
        onSuccess("Payment is processing. We will confirm it shortly.", paymentIntentId, cardholderName);
      } else {
        onSuccess("Payment was submitted.", paymentIntentId, cardholderName);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to process payment.";
      setLocalError(message);
      onFailure(message);
    } finally {
      setSubmitting(false);
    }
  }

  const elementStyle = {
    base: {
      fontSize: "15px",
      color: "#111827",
      fontFamily: "\"Avenir Next\", \"Segoe UI\", Helvetica, Arial, sans-serif",
      "::placeholder": { color: "#8B8B8B" },
    },
    invalid: {
      color: "#dc2626",
    },
  };

  return (
    <form className="space-y-4" onSubmit={onConfirmPayment}>
      <div className="rounded-[20px] bg-white px-6 py-6 text-slate-950 shadow-sm">
        <div className="flex items-center gap-3">
          <svg
            aria-hidden="true"
            className="h-6 w-6 shrink-0 text-[#5946f4]"
            viewBox="0 0 28 28"
            fill="none"
          >
            <rect x="4" y="7" width="20" height="14" rx="2.5" stroke="currentColor" strokeWidth="2.5" />
            <path d="M5.5 12H22.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <p className="text-[16px] font-extrabold leading-5 text-slate-950 sm:text-[18px] sm:leading-6">
            Payment Details
          </p>
        </div>

        <div className="mt-6">
          <label className="block text-[13px] font-bold leading-none text-slate-700">Cardholder Name</label>
          <input
            value={cardholderName}
            onChange={(e) => setCardholderName(e.target.value)}
            className="mt-3 h-[50px] w-full rounded-[10px] border border-slate-300 px-4 text-[15px] text-slate-950 outline-none transition placeholder:text-[#8B8B8B] focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
            placeholder=""
          />
        </div>

        <div className="mt-6">
          <label className="block text-[13px] font-bold leading-none text-slate-700">Card Number</label>
          <div className="mt-3 flex h-[50px] items-center rounded-[10px] border border-slate-300 px-4 transition focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-500/20">
            <CardNumberElement
              className="w-full"
              options={{
                showIcon: false,
                placeholder: "1234 5678 9012 3456",
                style: elementStyle,
              }}
            />
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[13px] font-bold leading-none text-slate-700">Expiry Date</label>
              <div className="mt-3 flex h-[50px] items-center rounded-[10px] border border-slate-300 px-4 transition focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-500/20">
                <CardExpiryElement
                  className="w-full"
                  options={{
                    placeholder: "MM/YY",
                    style: elementStyle,
                  }}
                />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-bold leading-none text-slate-700">CVC</label>
              <div className="mt-3 flex h-[50px] items-center rounded-[10px] border border-slate-300 px-4 transition focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-500/20">
                <CardCvcElement
                  className="w-full"
                  options={{
                    placeholder: "123",
                    style: elementStyle,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {localError ? <p className="mt-4 text-sm font-medium text-red-700">{localError}</p> : null}

        <button
          type="submit"
          className="mt-7 inline-flex h-[54px] w-full items-center justify-center rounded-[14px] bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-6 text-[16px] font-extrabold text-white shadow-xl shadow-violet-600/20 transition-opacity disabled:cursor-not-allowed disabled:opacity-60 sm:text-[18px]"
          disabled={!stripe || !elements || submitting}
        >
          {submitting ? "Processing..." : sendLabel}
        </button>
      </div>
    </form>
  );
}
