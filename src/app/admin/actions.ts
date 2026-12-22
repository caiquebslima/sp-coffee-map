"use server";

import { redirect } from "next/navigation";
import { savePlace } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth/admin";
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
  revalidateAll();
  redirect("/admin?salvo=1");
}

export async function deleteReview(form: FormData) {
  await requireAdmin();
  const db = await createServerClient();
  const { error } = await db.from("reviews").delete().eq("id", Number(form.get("id")));
  if (error) throw new Error(error.message);
  revalidateAll();
  redirect("/admin?apagada=1");
}

export async function signOut() {
  const db = await createServerClient();
  await db.auth.signOut();
  redirect("/admin/login");
}
