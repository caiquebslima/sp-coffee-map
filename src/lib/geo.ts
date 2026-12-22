/** "lat, lng" as Google Maps copies it (right-click a place, click the numbers) -> numbers, or null
 * when it isn't that or the point is outside Brazil (a swapped or mistyped pair). */
export function parseCoordinates(text: string): { lat: number; lng: number } | null {
  const m = text.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const [lat, lng] = [Number(m[1]), Number(m[2])];
  return lat >= -34 && lat <= 6 && lng >= -74 && lng <= -28 ? { lat, lng } : null;
}

export const SP_CENTER = { lat: -23.5505, lng: -46.6333 }; // Praça da Sé

/** A box around the city; it takes in the edges of a few neighbouring ones. */
export const inSaoPaulo = ({ lat, lng }: { lat: number; lng: number }) =>
  lat >= -24.01 && lat <= -23.35 && lng >= -46.83 && lng <= -46.36;
