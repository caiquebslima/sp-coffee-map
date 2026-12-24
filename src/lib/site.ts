import type { Place } from "@/lib/places";

/** The public address, for links that search engines and agents read. */
export const SITE = (process.env.SITE_URL || "https://boraumcafe.vercel.app").replace(/\/$/, "");

export const fullName = (p: Pick<Place, "brand" | "unit">) =>
  p.unit ? `${p.brand} · ${p.unit}` : p.brand;

/** schema.org facts about a café, ready to go inside a <script>. */
export function cafeJsonLd(p: Place, mapUrl: string) {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "CafeOrCoffeeShop",
    name: fullName(p),
    url: `${SITE}/cafe/${p.slug}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: p.address,
      addressLocality: "São Paulo",
      addressRegion: "SP",
      addressCountry: "BR",
    },
    geo: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lng },
    hasMap: mapUrl,
    ...(p.instagram && { sameAs: [p.instagram] }),
    ...(p.photo && { image: p.photo }),
    // A "</script>" in a name must not end the tag.
  }).replace(/</g, "\\u003c");
}
