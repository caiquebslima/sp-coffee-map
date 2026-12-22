// The one way pages read public places: new features add fields here.
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isHot } from "@/lib/filter";
import { fetchAll } from "@/lib/paging";
import { photoUrl } from "@/lib/photo-store";
import { createPublicClient } from "@/lib/supabase/server";

export type Place = {
  id: string;
  slug: string;
  brandId: string;
  brand: string;
  franchise: boolean;
  unit: string | null;
  address: string;
  neighborhood: string | null;
  instagram: string | null;
  mapsUrl: string | null;
  /** Address of the approved photo of the front, if any. */
  photo: string | null;
  lat: number;
  lng: number;
  badges: string[];
  improve: string[];
  /** Approved typed items liked here, most picked first. */
  dishes: string[];
  /** Total reviews. */
  reviews: number;
  hot: boolean;
  /** Tag slug -> how many people liked it here. */
  likes: Record<string, number>;
};
export type Tag = { slug: string; label: string };

export async function getMapData(): Promise<{ places: Place[]; tags: Tag[]; dishes: Tag[] }> {
  "use cache";
  cacheLife("daily");
  cacheTag("content");
  const db = createPublicClient();
  const [rows, badges, totals, tags, photos] = await Promise.all([
    fetchAll((a, b) =>
      db
        .from("places")
        .select(
          "id, slug, brand_id, unit, address, neighborhood, instagram, maps_url, lat, lng, brands(name, franchise)",
        )
        .eq("status", "published")
        .order("id")
        .range(a, b),
    ),
    fetchAll((a, b) => db.rpc("place_badges").range(a, b)),
    fetchAll((a, b) => db.rpc("review_counts").range(a, b)),
    db.from("tags").select("slug, label, kind").eq("active", true).order("position").order("label"),
    fetchAll((a, b) =>
      db.from("place_photos").select("place_id, path").eq("approved", true).order("id").range(a, b),
    ),
  ]);
  if (tags.error) throw new Error(tags.error.message);
  const photo = new Map(photos.map((p) => [p.place_id, photoUrl(p.path)]));
  const byPlace = new Map(badges.map((b) => [b.place_id, b]));
  const total = new Map(totals.map((t) => [t.place_id, t]));
  const chips = tags.data.filter((t) => t.kind !== "prato");
  const dishes = tags.data.filter((t) => t.kind === "prato");
  const isDish = new Set(dishes.map((d) => d.slug));
  const notDish = (slug: string) => !isDish.has(slug);
  const likedDishes = (counts: unknown) =>
    Object.entries((counts ?? {}) as Record<string, number>)
      .filter(([slug]) => isDish.has(slug))
      .sort((a, b) => b[1] - a[1])
      .map(([slug]) => slug);
  const places = rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    brandId: r.brand_id,
    brand: r.brands!.name,
    franchise: r.brands!.franchise,
    unit: r.unit,
    // The database refuses to publish a place without these three.
    address: r.address!,
    lat: r.lat!,
    lng: r.lng!,
    neighborhood: r.neighborhood,
    instagram: r.instagram,
    mapsUrl: r.maps_url,
    photo: photo.get(r.id) ?? null,
    badges: (byPlace.get(r.id)?.badges ?? []).filter(notDish),
    improve: (byPlace.get(r.id)?.improve ?? []).filter(notDish),
    dishes: likedDishes(byPlace.get(r.id)?.liked_counts),
    reviews: total.get(r.id)?.reviews ?? 0,
    hot: isHot(total.get(r.id)?.recent ?? 0),
    likes: (byPlace.get(r.id)?.liked_counts ?? {}) as Record<string, number>,
  }));
  places.sort((a, b) => a.brand.localeCompare(b.brand, "pt-BR"));
  return { places, tags: chips, dishes };
}
