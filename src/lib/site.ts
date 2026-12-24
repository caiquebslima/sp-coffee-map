import type { Place } from "@/lib/places";

const DEFAULT_SITE = "https://boraumcafe.vercel.app";

/** SITE_URL is typed by hand: take it with or without "https://", never break the build. */
export function siteUrl(input = "") {
  // Quotes copied along with the value are not part of it.
  const value = input.trim().replace(/^["']+|["']+$/g, "");
  const url = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  return value && URL.canParse(url) ? new URL(url).origin : DEFAULT_SITE;
}

/** The public address, for links that search engines and agents read. */
export const SITE = siteUrl(process.env.SITE_URL);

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
