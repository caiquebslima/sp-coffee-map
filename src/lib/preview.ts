// What WhatsApp and friends show for a shared café link.
import type { Place, Tag } from "@/lib/places";

type Previewed = Pick<Place, "brand" | "unit" | "address" | "badges" | "likes">;

export function previewFor(place: Previewed, tags: Tag[]) {
  const count = (slug: string) => place.likes[slug] ?? 0;
  const liked = tags
    .filter((t) => place.badges.includes(t.slug) || count(t.slug))
    .sort((a, b) => count(b.slug) - count(a.slug))
    .slice(0, 3)
    .map((t) => t.label);
  return {
    title: place.unit ? `${place.brand} · ${place.unit}` : place.brand,
    description: liked.length
      ? `${place.address} · O que gostaram: ${liked.join(", ")}`
      : place.address,
  };
}
