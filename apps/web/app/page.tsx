import { redirect } from 'next/navigation';

function getMobileWebUrl(): string {
  return (
    process.env.MOBILE_WEB_URL ||
    process.env.NEXT_PUBLIC_MOBILE_WEB_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.NODE_ENV !== 'production' ? 'http://localhost:8081' : '')
  ).replace(/\/+$/, '');
}

export default async function Home({
  searchParams,
}: {
  searchParams?: Promise<{ ref?: string | string[] }>;
}) {
  const params = await searchParams;
  const ref = Array.isArray(params?.ref) ? params?.ref[0] : params?.ref;
  const mobileWebUrl = getMobileWebUrl();

  if (ref && mobileWebUrl) {
    const url = new URL(mobileWebUrl);
    url.searchParams.set('ref', ref);
    redirect(url.toString());
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-100 px-6 py-12">
      <section className="w-full max-w-xl rounded-3xl border border-stone-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
          Fundraising Cards
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-stone-900">
          Public donor pages are served from <code>/card/[slug]</code>
        </h1>
        <p className="mt-4 text-base leading-7 text-stone-600">
          This web app renders shared fundraising cards for external donors. Open a published link
          such as <code>/card/demo-slug</code> to preview the public card experience.
        </p>
      </section>
    </main>
  );
}
