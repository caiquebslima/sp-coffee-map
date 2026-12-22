export function filterPlaces<T extends { badges: string[] }>(places: T[], chips: string[]): T[] {
  return places.filter((p) => chips.every((c) => p.badges.includes(c)));
}

export function mapsLink(p: { brand: string; address: string | null; mapsUrl: string | null }) {
  if (p.mapsUrl) return p.mapsUrl;
  const query = encodeURIComponent(`${p.brand} ${p.address ?? ""} São Paulo`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

/** "Em alta": more than 5 reviews in the last 3 days. */
export const isHot = (recent: number) => recent > 5;
