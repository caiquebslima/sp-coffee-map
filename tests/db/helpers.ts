import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";

const client = (key: string) =>
  createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false },
  });
export const service = () => client(process.env.SUPABASE_SERVICE_ROLE_KEY!);
export const anon = () => client(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

export function ok<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data as NonNullable<T>;
}

/** Empties the app tables (not tags or auth) so each test starts clean. */
export async function resetTables() {
  const db = service();
  ok(await db.from("reviews").delete().gt("id", 0));
  ok(await db.from("submission_log").delete().gt("id", 0));
  ok(await db.from("review_log").delete().gt("id", 0));
  ok(await db.from("tags").delete().eq("kind", "prato"));
  ok(await db.from("place_suggestions").delete().gt("id", 0));
  ok(await db.from("places").delete().neq("slug", ""));
  ok(await db.from("brands").delete().neq("name", ""));
  ok(await db.from("admins").delete().neq("email", ""));
}

let n = 0;
export async function insertPlace() {
  // Taken before any await: tests call this in parallel.
  const id = `${++n}-${Date.now()}`;
  const db = service();
  const name = `Café ${id}`;
  const brand = ok(await db.from("brands").insert({ name }).select().single());
  return ok(
    await db
      .from("places")
      .insert({
        brand_id: brand.id,
        slug: `cafe-${id}`,
        address: "Rua A, 1",
        lat: -23.5,
        lng: -46.6,
        status: "published",
      })
      .select()
      .single(),
  );
}

/** A signed-in client for a throwaway user; pass admin=true to allowlist its email. */
export async function signedIn(email: string, admin = false) {
  const db = service();
  const password = "test-password-123";
  await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (admin) ok(await db.from("admins").upsert({ email }));
  const user = anon();
  const { error } = await user.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return user;
}
