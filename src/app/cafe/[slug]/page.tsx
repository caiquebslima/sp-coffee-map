import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DIETARY, DIETARY_NOTICE, mapsLink } from "@/lib/filter";
import { getMapData } from "@/lib/places";
import { previewFor } from "@/lib/preview";
import { cafeJsonLd, fullName } from "@/lib/site";

export async function generateStaticParams() {
  const { places } = await getMapData();
  // The build refuses an empty list; "-" is not a café and gets "not found".
  return places.length ? places.map((p) => ({ slug: p.slug })) : [{ slug: "-" }];
}

async function find(slug: string) {
  const data = await getMapData();
  return { ...data, place: data.places.find((p) => p.slug === slug) };
}

export async function generateMetadata({ params }: PageProps<"/cafe/[slug]">): Promise<Metadata> {
  const { place, tags } = await find((await params).slug);
  if (!place) return {};
  const { title, description } = previewFor(place, tags);
  const where = place.neighborhood ? ` em ${place.neighborhood}` : "";
  return {
    title: `${title}: café${where}, São Paulo | Bora um Café?`,
    description,
    alternates: { canonical: `/cafe/${place.slug}` },
    openGraph: {
      title,
      description,
      url: `/cafe/${place.slug}`,
      siteName: "Bora um Café?",
      locale: "pt_BR",
      type: "website",
      images: [{ url: `/og/${place.slug}`, width: 1200, height: 630, alt: title }],
    },
  };
}

/** One café as a plain page: what search engines and agents read. */
export default async function Cafe({ params }: PageProps<"/cafe/[slug]">) {
  const { place, places, tags, dishes } = await find((await params).slug);
  if (!place) notFound();
  const liked = tags
    .filter((t) => place.badges.includes(t.slug) || place.likes[t.slug])
    .sort((a, b) => (place.likes[b.slug] ?? 0) - (place.likes[a.slug] ?? 0));
  const specialties = dishes.filter((d) => place.dishes.includes(d.slug));
  const others = places.filter((p) => p.brandId === place.brandId && p.id !== place.id);

  return (
    <main className="mx-auto max-w-prose px-5 py-6 leading-relaxed">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: cafeJsonLd(place, mapsLink(place)) }}
      />
      <p>
        <Link href={`/?cafe=${place.slug}`} className="button">
          ← Ver no mapa
        </Link>
      </p>
      <h1>{fullName(place)}</h1>
      <p className="text-muted">
        {place.neighborhood ? `${place.neighborhood}, São Paulo` : "São Paulo"}
      </p>
      <p>{place.address}</p>
      <p className="mt-4 flex flex-wrap gap-2">
        <a className="button primary" href={mapsLink(place)} target="_blank" rel="noreferrer">
          Como chegar
        </a>
        {place.instagram && (
          <a className="button" href={place.instagram} target="_blank" rel="noreferrer">
            Instagram
          </a>
        )}
      </p>
      {place.photo && (
        // Already sized and compressed on upload.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={place.photo}
          alt={`Fachada: ${fullName(place)}`}
          className="mt-4 aspect-[4/3] w-full rounded-2xl object-cover"
        />
      )}
      {liked.length > 0 && (
        <>
          <h2>O que gostaram</h2>
          <ul className="list-disc pl-5">
            {liked.map((t) => (
              <li key={t.slug}>{t.label}</li>
            ))}
          </ul>
        </>
      )}
      {liked.some((t) => DIETARY.includes(t.slug)) && (
        <p className="mt-2 text-sm text-muted">{DIETARY_NOTICE}</p>
      )}
      {specialties.length > 0 && (
        <>
          <h2>Especialidades daqui</h2>
          <p>{specialties.map((d) => d.label).join(", ")}</p>
        </>
      )}
      {others.length > 0 && (
        <>
          <h2>Outras unidades</h2>
          <ul className="list-disc pl-5">
            {others.map((p) => (
              <li key={p.id}>
                <Link href={`/cafe/${p.slug}`}>{fullName(p)}</Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-6">
        <Link href="/cafes" className="underline">
          Todos os cafés
        </Link>
      </p>
    </main>
  );
}
