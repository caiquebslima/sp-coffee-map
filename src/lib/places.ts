// The one way pages read public places: new features add fields here.
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { fetchAll } from "@/lib/paging";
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
  lat: number;
  lng: number;
  badges: string[];
  improve: string[];
};
export type Tag = { slug: string; label: string };

export async function getMapData(): Promise<{ places: Place[]; tags: Tag[] }> {
  "use cache";
  cacheLife("daily");
  cacheTag("content");
  const db = createPublicClient();
  const [rows, badges, tags] = await Promise.all([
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
    db.from("tags").select("slug, label").eq("active", true).order("position"),
  ]);
  if (tags.error) throw new Error(tags.error.message);
  const byPlace = new Map(badges.map((b) => [b.place_id, b]));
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
    badges: byPlace.get(r.id)?.badges ?? [],
    improve: byPlace.get(r.id)?.improve ?? [],
  }));
  places.sort((a, b) => a.brand.localeCompare(b.brand, "pt-BR"));
  return { places, tags: tags.data };
}
