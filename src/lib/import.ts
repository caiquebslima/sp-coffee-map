import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";
import { fetchAll } from "@/lib/paging";
import { uniqueSlug } from "@/lib/text";

export type CsvRow = Record<
  "marca" | "unidade" | "endereco" | "lat" | "lng" | "instagram" | "franquia",
  string
>;

export function toImportRows(rows: CsvRow[]) {
  const seen = new Set<string>();
  return rows.map((r) => {
    const importKey = `${r.marca}|${r.unidade}`;
    if (seen.has(importKey)) throw new Error(`Linha repetida (marca|unidade): ${importKey}`);
    seen.add(importKey);
    const lat = r.lat ? Number(r.lat) : null;
    const lng = r.lng ? Number(r.lng) : null;
    const address = r.endereco || null;
    const complete = address !== null && lat !== null && lng !== null;
    return {
      importKey,
      brand: r.marca,
      franchise: r.franquia === "sim",
      unit: r.unidade || null,
      address,
      lat,
      lng,
      instagram: r.instagram || null,
      status: complete ? ("published" as const) : ("draft" as const),
    };
  });
}

/** Adds what isn't there yet. Existing brands and places are left alone, so admin edits survive. */
export async function importPlaces(db: SupabaseClient<Database>, csv: CsvRow[]) {
  const rows = toImportRows(csv);
  const brands = [...new Map(rows.map((r) => [r.brand, r.franchise]))].map(([name, franchise]) => ({
    name,
    franchise,
  }));
  const saved = await db
    .from("brands")
    .upsert(brands, { onConflict: "name", ignoreDuplicates: true });
  if (saved.error) throw new Error(saved.error.message);

  const ids = new Map(
    (await fetchAll((a, b) => db.from("brands").select("id, name").order("id").range(a, b))).map(
      (x) => [x.name, x.id],
    ),
  );
  const existing = await fetchAll((a, b) =>
    db.from("places").select("import_key, slug").order("id").range(a, b),
  );
  const keys = new Set(existing.map((p) => p.import_key));
  const slugs = new Set(existing.map((p) => p.slug));

  const added = rows
    .filter((r) => !keys.has(r.importKey))
    .map(({ importKey, brand, franchise, ...place }) => {
      void franchise; // belongs to the brand, saved above
      const slug = uniqueSlug(`${brand} ${place.unit ?? ""}`, slugs);
      slugs.add(slug);
      return { ...place, slug, import_key: importKey, brand_id: ids.get(brand)! };
    });
  if (added.length) {
    const { error } = await db.from("places").insert(added);
    if (error) throw new Error(error.message);
  }
  return added;
}
