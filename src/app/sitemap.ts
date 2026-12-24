import type { MetadataRoute } from "next";
import { getMapData } from "@/lib/places";
import { SITE } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { places } = await getMapData();
  const paths = ["/", "/cafes", "/privacidade", ...places.map((p) => `/cafe/${p.slug}`)];
  return paths.map((path) => ({ url: `${SITE}${path}` }));
}
