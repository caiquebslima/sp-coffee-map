"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { savePlace } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth/admin";
import { photoName, toWebp } from "@/lib/photo";
import { deletePhotos, publishPhoto, removePhotos, uploadPhoto } from "@/lib/photo-store";
import { dishName } from "@/lib/review";
import { revalidateAll } from "@/lib/revalidate";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerClient } from "@/lib/supabase/server";

export async function save(_: string | null, form: FormData): Promise<string | null> {
  await requireAdmin();
  const error = await savePlace(await createServerClient(), {
    ...Object.fromEntries(form),
    franchise: form.has("franchise"),
    tags: form.getAll("tags"),
  });
  if (error) return error;
  // The suggestion this café came from is done with.
  const suggestion = Number(form.get("suggestion"));
  if (suggestion) await removeSuggestion(suggestion);
  revalidateAll();
  redirect("/admin?salvo=1");
}

export async function deleteReview(form: FormData) {
  await requireAdmin();
  const db = await createServerClient();
  const { error } = await db
    .from("reviews")
    .delete()
    .eq("id", Number(form.get("id")));
  if (error) throw new Error(error.message);
  revalidateAll();
  redirect("/admin?apagada=1");
}

/** Approves (with the name as corrected) or rejects an item a reviewer typed. */
export async function decideDish(form: FormData) {
  await requireAdmin();
  const approve = form.get("decision") === "approve";
  const label = dishName.safeParse(form.get("label"));
  if (approve && !label.success) redirect("/admin?nome=1");
  const db = await createServerClient();
  const { error } = await db
    .from("tags")
    .update(approve ? { active: true, label: label.data } : { rejected: true })
    .eq("id", Number(form.get("id")));
  if (error) throw new Error(error.message);
  revalidateAll();
  redirect("/admin");
}

async function removeSuggestion(id: number) {
  const db = await createServerClient();
  const { error } = await db.from("place_suggestions").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function discardSuggestion(form: FormData) {
  await requireAdmin();
  await removeSuggestion(Number(form.get("id")));
  redirect("/admin");
}

export async function signOut() {
  const db = await createServerClient();
  await db.auth.signOut();
  redirect("/admin/login");
}

/** The owner's own photo: published at once. Returns an error message, or null. */
export async function savePhoto(form: FormData): Promise<string | null> {
  await requireAdmin();
  const placeId = z.uuid().safeParse(form.get("placeId"));
  const webp = await toWebp(form.get("photo"));
  if (!placeId.success || !webp) return "Não deu para usar essa imagem.";
  const path = photoName(placeId.data);
  if (!(await uploadPhoto(path, webp))) return "Não deu para enviar a foto.";
  const added = await createAdminClient()
    .from("place_photos")
    .insert({ place_id: placeId.data, path })
    .select("id")
    .single();
  if (added.error) {
    await removePhotos([path]);
    return added.error.message;
  }
  await publishPhoto(added.data.id);
  revalidateAll();
  refresh();
  return null;
}

/** Approves a waiting photo, or deletes a photo (refused, or taken down). */
export async function decidePhoto(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  if (form.get("decision") === "approve") await publishPhoto(id);
  else {
    const gone = await createAdminClient().from("place_photos").select("id, path").eq("id", id);
    if (gone.error) throw new Error(gone.error.message);
    await deletePhotos(gone.data);
  }
  revalidateAll();
  refresh();
}
