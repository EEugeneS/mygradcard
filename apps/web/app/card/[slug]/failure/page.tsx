"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams } from "next/navigation";

import { shareGraduationCard } from "@/lib/share-card";

import PublicCardShell from "../public-card-shell";

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="h-20 w-20 text-white">
      <path
        d="M18 6L6 18M6 6l12 12"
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

export default function PaymentFailurePage() {
  const params = useParams<{ slug: string }>();
  const rawSlug = typeof params?.slug === "string" ? params.slug : "";
  const slug = useMemo(() => decodeURIComponent(rawSlug), [rawSlug]);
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
        <div
          className="fixed inset-0 overflow-y-auto px-4 py-6"
          style={{ backgroundColor: "var(--background)" }}
        >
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

            {/* Failure icon */}
            <div className="flex items-center justify-center">
              <div className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-red-400 to-red-500 shadow-lg">
                <XIcon />
              </div>
            </div>

            {/* Main content box */}
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <h1 className="text-center !text-[20px] sm:!text-[24px] font-extrabold tracking-normal !text-black">Payment Failed</h1>

              {/* Notification */}
              <div className="mt-5 rounded-2xl bg-red-50 px-4 py-3 ring-1 ring-red-200">
                <p className="text-center text-sm font-medium text-red-900">Please try again.</p>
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
