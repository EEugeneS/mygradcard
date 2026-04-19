"use client";

import { useState } from "react";
import { PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";

type StripePaymentFormProps = {
  donorName: string;
  amount: number;
  onBack: () => void;
  onSuccess: (message: string) => void;
  onFailure: (message: string) => void;
};

export default function StripePaymentForm({
  donorName,
  amount,
  onBack,
  onSuccess,
  onFailure,
}: StripePaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const formattedAmount = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);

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

    const result = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: window.location.href,
      },
      redirect: "if_required",
    });

    if (result.error) {
      const message = result.error.message || "Payment could not be completed.";
      setLocalError(message);
      onFailure(message);
      setSubmitting(false);
      return;
    }

    if (result.paymentIntent?.status === "succeeded") {
      onSuccess("Payment submitted successfully.");
    } else if (result.paymentIntent?.status === "processing") {
      onSuccess("Payment is processing. We will confirm it shortly.");
    } else {
      onSuccess("Payment was submitted.");
    }

    setSubmitting(false);
  }

  return (
    <form className="mt-4 space-y-4" onSubmit={onConfirmPayment}>
      <div className="rounded-xl border border-emerald-200 bg-white p-3 text-sm text-zinc-700">
        <p className="font-medium text-zinc-900">{donorName}</p>
        <p className="mt-1 text-zinc-600">{formattedAmount}</p>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-white p-3">
        <PaymentElement />
      </div>

      {localError ? <p className="text-sm text-red-700">{localError}</p> : null}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex flex-1 items-center justify-center rounded-full border border-emerald-200 px-5 py-3 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-50"
          disabled={submitting}
        >
          Back
        </button>

        <button
          type="submit"
          className="inline-flex flex-1 items-center justify-center rounded-full bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={!stripe || !elements || submitting}
        >
          {submitting ? "Processing..." : "Pay now"}
        </button>
      </div>
    </form>
  );
}