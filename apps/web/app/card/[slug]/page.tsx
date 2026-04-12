"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

import { getPublicCardBySlug, type PublicCard } from "@/lib/card";

type ViewState = "loading" | "ready" | "not-found" | "error";

export default function PublicCardPage() {
  const params = useParams<{ slug: string }>();
  const rawSlug = typeof params?.slug === "string" ? params.slug : "";
  const slug = useMemo(() => decodeURIComponent(rawSlug), [rawSlug]);

  const [state, setState] = useState<ViewState>("loading");
  const [card, setCard] = useState<PublicCard | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

  return (
    <main className="min-h-screen bg-zinc-100 px-4 py-6">
      <div className="mx-auto w-full max-w-md rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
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
                Payments are not connected yet, but this is the reserved donation entry point for
                the public card page.
              </p>
              <button
                type="button"
                className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
              >
                Donate
              </button>
            </div>
          </article>
        ) : null}
      </div>
    </main>
  );
}
