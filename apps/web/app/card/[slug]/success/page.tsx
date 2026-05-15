"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";

import { shareGraduationCard } from "@/lib/share-card";

import PublicCardShell from "../public-card-shell";

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="h-20 w-20 text-white">
      <path
        d="M20 6L9 17l-5-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5">
      <circle cx="18" cy="5" r="3" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="6" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="18" cy="19" r="3" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M8.7 10.7 15.3 6.3M8.7 13.3l6.6 4.4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export default function PaymentSuccessPage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const rawSlug = typeof params?.slug === "string" ? params.slug : "";
  const slug = useMemo(() => decodeURIComponent(rawSlug), [rawSlug]);
  const amountValue = useMemo(() => Number(searchParams.get("amount") || ""), [searchParams]);
  const [shareFeedback, setShareFeedback] = useState("");

  async function onShareCard(card: { ownerName: string; ownerSchool: string }) {
    const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
    const link = `${baseUrl}/card/${encodeURIComponent(slug)}`;

    try {
      const result = await shareGraduationCard({
        link,
        ownerName: card.ownerName,
        ownerSchool: card.ownerSchool,
      });

      if (result === "shared") {
        setShareFeedback("Share sheet opened");
      } else if (result === "copied") {
        setShareFeedback("Copied message + link");
      }
    } catch {
      setShareFeedback("Share failed. Please copy from browser address bar.");
    }
  }

  return (
    <PublicCardShell
      slug={slug}
      hideDefaultCardContent
      removeOuterFrame
      renderReady={(card) => (
        <div className="min-h-screen px-4 py-6" style={{ backgroundColor: "var(--background)" }}>
          <div className="mx-auto flex w-full max-w-md flex-col gap-6">
            {/* Header with owner info */}
            <div className="flex items-center justify-center gap-2 text-white">
              {card.ownerPhotoUrl ? (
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
            </div>

            {/* Success icon */}
            <div className="flex items-center justify-center">
              <div className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-green-400 to-green-500 shadow-lg">
                <CheckIcon />
              </div>
            </div>

            {/* Main content box */}
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <h1 className="text-center !text-[20px] sm:!text-[24px] font-extrabold tracking-normal !text-black">Payment Successful!</h1>
              <p className="mt-3 text-center text-lg text-slate-600">
                Thank you for your {Number.isFinite(amountValue) ? formatUsd(amountValue) : "generous"} gift!
              </p>

              {/* Notification */}
              <div className="mt-5 rounded-2xl bg-green-50 px-4 py-3 ring-1 ring-green-200">
                <p className="text-center text-sm text-green-900">
                  <span className="font-semibold">{card.ownerName || "The graduate"}</span> will be notified of your gift.
                </p>
              </div>

              <Link
                href={`/card/${encodeURIComponent(slug)}`}
                className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#b018f5] to-[#e60071] px-5 py-3 text-[14px] font-extrabold text-white shadow-[0_12px_24px_rgba(230,0,113,0.18)] transition hover:brightness-105 sm:text-[16px]"
              >
                Back to Card
              </Link>
            </div>

            {/* Help spread the word section */}
            <section className="rounded-2xl bg-white p-4 shadow-sm">
              <h3 className="ui-font max-w-full !text-[16px] !leading-5 font-extrabold tracking-normal !text-black sm:!text-[18px] sm:!leading-6">Help Spread the Word!</h3>
              <p className="mt-2 text-[11px] leading-4 text-slate-600 sm:text-[13px]">
                Please help support {card.ownerName || "this graduate"} by sharing their card with friends and family.
              </p>

              <button
                type="button"
                onClick={() => onShareCard(card)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#b018f5] to-[#e60071] px-5 py-3 text-[14px] font-extrabold text-white shadow-[0_12px_24px_rgba(230,0,113,0.18)] transition hover:brightness-105 sm:text-[16px]"
              >
                <ShareIcon />
                Share with Friends
              </button>

              {shareFeedback ? <p className="mt-2 text-sm text-slate-600">{shareFeedback}</p> : null}
            </section>
          </div>
        </div>
      )}
    />
  );
}
