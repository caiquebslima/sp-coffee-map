// Meeting a friend: their spot travels in the link after "#", which browsers never send to a server.
import { parseCoordinates } from "@/lib/geo";

export type Point = { lat: number; lng: number };
export type Friend = Point & { name: string };

/** Three decimals: about 100 m, enough to meet and not someone's front door. */
export function friendLink(origin: string, at: Point, name: string): string {
  const params = new URLSearchParams({ amigo: `${at.lat.toFixed(3)},${at.lng.toFixed(3)}` });
  if (name.trim()) params.set("nome", name.trim());
  return `${origin}/#${params}`;
}

export function parseFriend(hash: string): Friend | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const at = parseCoordinates(params.get("amigo") ?? "");
  if (!at) return null;
  return { ...at, name: params.get("nome")?.trim().slice(0, 30) || "Seu amigo" };
}

export function distanceKm(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const x = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.hypot(x, y) * 6371;
}

/** The fairest places first: the one whose longer trip is shortest, then the shorter total. */
export function meetSuggestions<T extends Point>(places: T[], me: Point, friend: Point, n = 3) {
  return places
    .map((place) => ({ place, mine: distanceKm(place, me), theirs: distanceKm(place, friend) }))
    .sort(
      (a, b) =>
        Math.max(a.mine, a.theirs) - Math.max(b.mine, b.theirs) ||
        a.mine + a.theirs - (b.mine + b.theirs),
    )
    .slice(0, n);
}
