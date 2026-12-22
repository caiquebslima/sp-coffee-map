"use server";

import { redirect } from "next/navigation";
import { savePlace } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth/admin";
import { dishName } from "@/lib/review";
import { revalidateAll } from "@/lib/revalidate";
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
