import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/lib/db/types";
import { parseCoordinates } from "@/lib/geo";
import { fetchAll } from "@/lib/paging";
import { slugify, uniqueSlug } from "@/lib/text";

const optional = z
  .string()
  .trim()
  .max(300)
  .transform((s) => s || null);
const link = optional.refine((s) => s === null || s.startsWith("https://"), {
  message: "O link precisa começar com https://",
});

const schema = z.object({
  id: optional,
  brand: z.string().trim().min(1, "Informe a marca").max(100),
  franchise: z.boolean(),
  unit: optional,
  neighborhood: optional,
  address: optional,
  instagram: link,
  maps_url: link,
  coordinates: z.string().trim(),
  status: z.enum(["published", "draft", "closed"]),
  tags: z.array(z.coerce.number().int()),
  /** The suggestion a new café comes from, or 0. */
  suggestion: z.coerce.number().int().catch(0),
});

/** Why a place can't be published yet, or null. */
export function missingToPublish(address: string | null, point: object | null): string | null {
  const missing = [!address && "endereço", !point && "coordenadas"].filter(Boolean);
  return missing.length ? `Para publicar falta: ${missing.join(" e ")}.` : null;
}

/**
 * A draft goes live the moment it gets its pin. Once it has one, "Rascunho" is a choice and stays.
 */
export function statusAfterSave(
  status: "published" | "draft" | "closed",
  hadPin: boolean,
  point: object | null,
  address: string | null,
) {
  const ready = status === "draft" && !hadPin && !missingToPublish(address, point);
  return ready ? "published" : status;
}

/** Saves the admin form (RLS still applies to `db`). Returns an error message, or null. */
export async function savePlace(
  db: SupabaseClient<Database>,
  input: unknown,
): Promise<string | null> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return parsed.error.issues[0].message;
  const { id, brand, franchise, coordinates, tags, suggestion, ...fields } = parsed.data;
  const point = coordinates ? parseCoordinates(coordinates) : null;
  if (coordinates && !point)
    return "Coordenadas inválidas: cole as do Google Maps (ex.: -23.5580, -46.6868).";
  const missing = fields.status === "published" && missingToPublish(fields.address, point);
  if (missing) return missing;

  const current = id
    ? (await db.from("places").select("brand_id, lat").eq("id", id).single()).data
    : null;
  const found = await db.from("brands").select("id").eq("name", brand).maybeSingle();
  if (found.error) return found.error.message;
  let brandId = found.data?.id;
  if (!brandId) {
    const made = await db.from("brands").insert({ name: brand, franchise }).select("id").single();
    if (made.error) return made.error.message;
    brandId = made.data.id;
  } else if (current?.brand_id === brandId) {
    const { error } = await db.from("brands").update({ franchise }).eq("id", brandId);
    if (error) return error.message;
  }

  const row = {
    ...fields,
    status: statusAfterSave(fields.status, current?.lat != null, point, fields.address),
    brand_id: brandId,
    lat: point?.lat ?? null,
    lng: point?.lng ?? null,
  };
  let placeId = id;
  if (id) {
    const { error } = await db.from("places").update(row).eq("id", id);
    if (error) return error.message;
  } else {
    const slugs = await fetchAll((a, b) =>
      db.from("places").select("slug").order("id").range(a, b),
    );
    const slug = uniqueSlug(
      `${slugify(brand)} ${row.unit ?? ""}`,
      new Set(slugs.map((p) => p.slug)),
    );
    const made = await db
      .from("places")
      .insert({ ...row, slug })
      .select("id")
      .single();
    if (made.error) return made.error.message;
    placeId = made.data.id;
  }

  const cleared = await db.from("place_tags").delete().eq("place_id", placeId!);
  if (cleared.error) return cleared.error.message;
  if (tags.length) {
    const { error } = await db
      .from("place_tags")
      .insert(tags.map((tag_id) => ({ place_id: placeId!, tag_id })));
    if (error) return error.message;
  }
  if (suggestion) {
    const { error } = await db.rpc("adopt_suggestion", {
      p_suggestion: suggestion,
      p_place: placeId!,
    });
    if (error) return error.message;
  }
  return null;
}
