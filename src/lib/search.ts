import type { Place } from "@/lib/places";
import { slugify } from "@/lib/text";

/** Cafés whose name, branch or neighbourhood has every word typed. */
export function searchPlaces<T extends Pick<Place, "brand" | "unit" | "neighborhood">>(
  places: T[],
  query: string,
): T[] {
  const whole = slugify(query);
  if (whole.length < 2) return [];
  const words = whole.split("-");
  const starts = (p: T) => Number(slugify(p.brand).startsWith(whole));
  return places
    .filter((p) => {
      const text = slugify(`${p.brand} ${p.unit ?? ""} ${p.neighborhood ?? ""}`);
      return words.every((w) => text.includes(w));
    })
    .sort((a, b) => starts(b) - starts(a) || a.brand.localeCompare(b.brand, "pt-BR"));
}
