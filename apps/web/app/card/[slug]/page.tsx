"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";

import { shareGraduationCard } from "@/lib/share-card";

import PublicCardShell from "./public-card-shell";

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export default function CardPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawSlug = typeof params?.slug === "string" ? params.slug : "";
  const slug = useMemo(() => decodeURIComponent(rawSlug), [rawSlug]);
  const affiliateCode = useMemo(() => {
    const raw = searchParams.get("aff") || "";
    return raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
  }, [searchParams]);
  const [customAmount, setCustomAmount] = useState("");
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [donorName, setDonorName] = useState("");
  const [shareFeedback, setShareFeedback] = useState("");
  const templateYear = new Date().getFullYear();

  const presetAmounts = [25, 50, 75, 100, 150, 200];
  const maxCustomAmount = 10000;

  const normalizedAmount = useMemo(() => {
    if (selectedAmount && selectedAmount > 0) {
      return selectedAmount;
    }

    const parsed = Number(customAmount);
    return Number.isFinite(parsed) && parsed > 0 && parsed <= maxCustomAmount ? parsed : 0;
  }, [customAmount, selectedAmount]);

  function buildPaymentQuery(amount: number): string {
    const query = new URLSearchParams();
    query.set("amount", amount.toFixed(2));

    if (affiliateCode) {
      query.set("aff", affiliateCode);
    }

    const trimmedDonorName = donorName.trim();
    if (trimmedDonorName) {
      query.set("donorName", trimmedDonorName);
    }

    return query.toString();
  }

  function formatGraduateSchool(school: string): string {
    const trimmed = school.trim();
    if (!trimmed) {
      return "Graduate";
    }

    return /\bgraduate\b/i.test(trimmed) ? trimmed : `${trimmed} Graduate`;
  }

  async function onShareCard(card: { ownerName: string; ownerSchool: string }) {
    const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
    const query = affiliateCode ? `?aff=${encodeURIComponent(affiliateCode)}` : "";
    const link = `${baseUrl}/card/${encodeURIComponent(slug)}${query}`;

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

  function HeartIcon() {
    return (
      <svg viewBox="0 0 24 24" aria-hidden className="h-6 w-6 text-[#ff4fa6]">
        <path d="M12 20.5s-6.8-4.1-9.2-7.8C.9 9.9 1.4 6.5 4 4.7c2.2-1.5 5-.9 7 1.2 2-2.1 4.8-2.7 7-1.2 2.6 1.8 3.1 5.2 1.2 8-2.4 3.7-9.2 7.8-9.2 7.8Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }

  function GiftIcon() {
    return (
      <svg viewBox="0 0 24 24" aria-hidden className="h-11 w-11 text-[#5946f4]">
        <path
          d="M20 12v10H4V12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M2 7h20v5H2z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 22V7"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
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

  return (
    <PublicCardShell
      slug={slug}
      hideDefaultCardContent
      removeOuterFrame
      renderReady={(card) => (
        <div className="min-h-screen px-4 py-6" style={{ backgroundColor: "var(--background)" }}>
          <div className="mx-auto flex w-full max-w-md flex-col gap-6">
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

            <section className="flex items-center justify-center">
              <div className="card-stamp-shell stamp-clip relative w-full overflow-hidden bg-transparent">
                {card.mediaUrl ? (
                  card.mediaType === "video" ? (
                    <video
                      src={card.mediaUrl}
                      controls
                      playsInline
                      className="card-stamp-media w-full bg-black"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={card.mediaUrl}
                      alt={card.title || "Shared fundraising media"}
                      className="card-stamp-media w-full"
                    />
                  )
                ) : (
                  <div className="flex h-full min-h-[460px] items-center justify-center bg-white/40 text-sm font-medium text-white/80">
                    No media uploaded
                  </div>
                )}

                <div className="card-template-shade pointer-events-none absolute inset-0" />

                <div className="pointer-events-none absolute left-4 right-4 bottom-4 flex flex-col items-center text-center text-white">
                  <div className="text-[26px] italic leading-none text-[#f8c94d] serif">Class of</div>
                  <div className="mt-1 text-[50px] leading-[54px] font-bold tracking-[0.14em] serif md:text-[56px]">
                    {templateYear}
                  </div>
                  <div className="mt-2 h-px w-[68%] bg-[rgba(255,215,90,0.75)]" />
                  <div className="mt-2 text-[21px] leading-6 font-semibold tracking-[0.18em] serif">
                    {(card.ownerName || "AUSTIN SAUNDERS").toUpperCase()}
                  </div>
                  <div className="mt-1 text-[13px] leading-[18px] font-medium italic serif">
                    {formatGraduateSchool(card.ownerSchool)}
                  </div>
                </div>

                <div aria-hidden className="stamp-edge stamp-edge-top" />
                <div aria-hidden className="stamp-edge stamp-edge-bottom" />
                <div aria-hidden className="stamp-edge stamp-edge-left" />
                <div aria-hidden className="stamp-edge stamp-edge-right" />
                <div aria-hidden className="stamp-corner stamp-corner-top-left" />
                <div aria-hidden className="stamp-corner stamp-corner-top-right" />
                <div aria-hidden className="stamp-corner stamp-corner-bottom-left" />
                <div aria-hidden className="stamp-corner stamp-corner-bottom-right" />
              </div>
            </section>

            <section className="card-surface p-6 shadow-md">
              <div className="flex items-start gap-3">
                <HeartIcon />
                <div className="min-w-0 flex-1">
                  <p className="ui-font max-w-full !text-[16px] !leading-5 font-extrabold tracking-normal !text-black sm:!text-[18px] sm:!leading-6">What&apos;s Next</p>
                  <p className="mt-2 whitespace-pre-wrap text-[11px] leading-4 text-slate-600 sm:text-[13px]">
                    {card.message || "Excited for the next chapter."}
                  </p>
                </div>
              </div>
            </section>

            <section className="card-surface px-6 py-7 text-center shadow-md">
              <div className="mx-auto flex w-full flex-col items-center">
                <GiftIcon />
                <h2 className="ui-font mt-4 max-w-full !text-[16px] !leading-5 font-extrabold tracking-normal !text-black sm:!text-[18px] sm:!leading-6">
                  Celebrate Their Achievement
                </h2>
                <p className="mt-2 max-w-full whitespace-nowrap text-[11px] leading-4 text-slate-600 sm:text-[13px]">
                  Send a graduation gift to help them start their next chapter.
                </p>
              </div>
            </section>

            <section className="card-surface p-6 shadow-md">
              <h3 className="ui-font text-center max-w-full !text-[16px] !leading-5 font-extrabold tracking-normal !text-black sm:!text-[18px] sm:!leading-6">Choose an Amount</h3>

              <div className="mt-5 grid grid-cols-3 gap-3">
                {presetAmounts.map((preset) => {
                  const isActive = selectedAmount === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setSelectedAmount(preset);
                        setCustomAmount("");
                      }}
                      className={
                        isActive
                          ? "mx-auto h-20 w-20 rounded-full border-2 border-slate-300 bg-[#5438f5] text-[16px] font-extrabold text-white shadow-[0_14px_28px_rgba(84,56,245,0.28)] ring-2 ring-white sm:h-24 sm:w-24"
                          : "mx-auto h-20 w-20 rounded-full border-2 border-slate-300 text-[16px] font-extrabold text-slate-700 hover:border-slate-400 sm:h-24 sm:w-24"
                      }
                    >
                      {formatUsd(preset)}
                    </button>
                  );
                })}
              </div>

              <p className="mt-4 text-sm font-medium text-slate-600">Or enter custom amount</p>
              <div className="mt-2 rounded-xl border border-slate-300 px-3 py-3">
                <label className="sr-only" htmlFor="custom-amount">
                  Custom amount
                </label>
                <input
                  id="custom-amount"
                  type="text"
                  inputMode="decimal"
                  value={customAmount}
                  onChange={(event) => {
                    const nextAmount = event.target.value.trim();
                    if (!/^\d*(\.\d{0,2})?$/.test(nextAmount)) {
                      return;
                    }

                    if (nextAmount && Number(nextAmount) > maxCustomAmount) {
                      return;
                    }

                    setCustomAmount(nextAmount);
                    setSelectedAmount(null);
                  }}
                  placeholder="Enter amount"
                  className="w-full border-none p-0 text-lg text-slate-900 outline-none"
                />
              </div>

              <label className="mt-3 block text-sm font-medium text-slate-700" htmlFor="donor-name">
                Your Name (Optional)
              </label>
              <input
                id="donor-name"
                value={donorName}
                onChange={(event) => setDonorName(event.target.value)}
                placeholder="Your name"
                className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3 text-base text-slate-900 outline-none ring-indigo-300 placeholder:text-slate-400 focus:ring"
              />

              <button
                type="button"
                disabled={normalizedAmount <= 0}
                onClick={() => {
                  if (normalizedAmount <= 0) {
                    return;
                  }
                  router.push(`/card/${slug}/donate?${buildPaymentQuery(normalizedAmount)}`);
                }}
                className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#5438f5] to-[#c000f5] px-5 py-3 text-lg font-semibold text-white shadow-[0_12px_24px_rgba(84,56,245,0.24)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300"
              >
                {normalizedAmount > 0 ? `Continue with ${formatUsd(normalizedAmount)}` : "Select an Amount"}
              </button>
            </section>

            <section className="rounded-2xl bg-white p-4 shadow-sm">
              <h3 className="ui-font max-w-full !text-[16px] !leading-5 font-extrabold tracking-normal !text-black sm:!text-[18px] sm:!leading-6">Help Us Reach More People!</h3>
              <p className="mt-2 text-[11px] leading-4 text-slate-600 sm:text-[13px]">
                Please support {card.ownerName || "this graduate"} by sharing this with friends and family.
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
