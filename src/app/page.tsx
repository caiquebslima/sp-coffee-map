import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Home } from "@/components/Home";
import { getMapData } from "@/lib/places";
import { previewFor } from "@/lib/preview";

/** A link to one café (?cafe=) gets that café's title, text and picture. */
export async function generateMetadata({ searchParams }: PageProps<"/">): Promise<Metadata> {
  const { cafe } = await searchParams;
  const home = { alternates: { canonical: "/" } };
  if (!cafe) return home;
  const { places, tags } = await getMapData();
  const place = places.find((p) => p.slug === cafe);
  if (!place) return home;
  const { title, description } = previewFor(place, tags);
  return {
    title: `${title} | Bora um Café?`,
    description,
    // The same café has its own page: that is the one to index.
    alternates: { canonical: `/cafe/${place.slug}` },
    openGraph: {
      title,
      description,
      siteName: "Bora um Café?",
      locale: "pt_BR",
      type: "website",
      images: [{ url: `/og/${place.slug}`, width: 1200, height: 630, alt: title }],
    },
  };
}

/** Tells Next the metadata above is meant to wait for the request; the page itself stays prebuilt. */
async function PerRequest() {
  await connection();
  return null;
}

/** The title bar and filter buttons in outline, where they will be, so nothing jumps in. */
function Loading() {
  return (
    <div
      role="status"
      className="flex flex-col gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]"
    >
      <span className="sr-only">Carregando o mapa…</span>
      <div className="h-[54px] w-full max-w-xl rounded-[1.75rem] border border-line bg-surface" />
      <div className="flex gap-2">
        <div className="h-11 w-56 rounded-full border border-line bg-surface" />
        <div className="h-11 w-11 rounded-full border border-line bg-surface" />
      </div>
    </div>
  );
}

export default async function Page() {
  const data = await getMapData();
  return (
    <>
      {/* Home reads ?cafe= from the address, which needs a Suspense boundary to prerender. */}
      <Suspense fallback={<Loading />}>
        <Home {...data} />
      </Suspense>
      <Suspense>
        <PerRequest />
      </Suspense>
    </>
  );
}
