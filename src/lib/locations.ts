import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/lib/db/types";
import { parseCoordinates } from "@/lib/geo";

const entry = z.strictObject({
  address: z.string().trim().min(1).optional(),
  neighborhood: z.string().trim().min(1).optional(),
  coordenadas: z.string().optional(),
});

/** Bulk address and coordinate filling by slug. Only empty fields are filled unless `overwrite`. */
export async function applyLocations(
  db: SupabaseClient<Database>,
  entries: Record<string, unknown>,
  overwrite = false,
): Promise<{ updated: string[]; problems: string[] }> {
  const updated: string[] = [];
  const problems: string[] = [];
  for (const [slug, raw] of Object.entries(entries)) {
    const parsed = entry.safeParse(raw);
    const point = parsed.data?.coordenadas ? parseCoordinates(parsed.data.coordenadas) : null;
    if (!parsed.success || (parsed.data.coordenadas && !point)) {
      problems.push(`${slug}: dados inválidos`);
      continue;
    }
    const { data: place, error } = await db
      .from("places")
      .select("address, neighborhood, lat, lng")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!place) {
      problems.push(`${slug}: não encontrado`);
      continue;
    }
    const { address, neighborhood } = parsed.data;
    const patch = {
      ...(address && (overwrite || !place.address) ? { address } : {}),
      ...(neighborhood && (overwrite || !place.neighborhood) ? { neighborhood } : {}),
      ...(point && (overwrite || place.lat === null || place.lng === null) ? point : {}),
    };
    if (!Object.keys(patch).length) continue;
    const result = await db.from("places").update(patch).eq("slug", slug);
    if (result.error) throw new Error(result.error.message);
    updated.push(slug);
  }
  return { updated, problems };
}
