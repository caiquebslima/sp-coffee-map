import type { Place, Tag } from "@/lib/places";
import { slugify } from "@/lib/text";

/** The names of a café's approved typed items. */
export const specialties = (p: Partial<Pick<Place, "dishes">>, dishes: Tag[]) =>
  (p.dishes ?? []).flatMap((slug) => dishes.find((d) => d.slug === slug)?.label ?? []);

/** Cafés whose name, branch, neighbourhood or specialties have every word typed. */
export function searchPlaces<
  T extends Pick<Place, "brand" | "unit" | "neighborhood"> & Partial<Pick<Place, "dishes">>,
>(places: T[], query: string, dishes: Tag[] = []): T[] {
  const whole = slugify(query);
  if (whole.length < 2) return [];
  const words = whole.split("-");
  const starts = (p: T) => Number(slugify(p.brand).startsWith(whole));
  return places
    .filter((p) => {
      const special = specialties(p, dishes).join(" ");
      const text = slugify(`${p.brand} ${p.unit ?? ""} ${p.neighborhood ?? ""} ${special}`);
      return words.every((w) => text.includes(w));
    })
    .sort((a, b) => starts(b) - starts(a) || a.brand.localeCompare(b.brand, "pt-BR"));
}
