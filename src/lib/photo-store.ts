import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

const bucket = () => createAdminClient().storage.from("photos");

export const photoUrl = (path: string) =>
  `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/photos/${path}`;

export async function uploadPhoto(path: string, bytes: Buffer) {
  const { error } = await bucket().upload(path, bytes, {
    contentType: "image/webp",
    cacheControl: "86400", // a day, so a removed photo doesn't linger in caches
  });
  return !error;
}

/** Throws if storage refuses, so a photo never stays public unnoticed. */
export async function removePhotos(paths: string[]) {
  if (!paths.length) return;
  const { error } = await bucket().remove(paths);
  if (error) throw new Error(error.message);
}

/** Deletes the files first: if that fails, the rows stay and it can be tried again. */
export async function deletePhotos(rows: { id: number; path: string }[]) {
  if (!rows.length) return;
  await removePhotos(rows.map((r) => r.path));
  const ids = rows.map((r) => r.id);
  const { error } = await createAdminClient().from("place_photos").delete().in("id", ids);
  if (error) throw new Error(error.message);
}

/** Makes this the café's one photo: its other photos, approved or waiting, are deleted. */
export async function publishPhoto(id: number) {
  const db = createAdminClient();
  const photo = await db.from("place_photos").select("place_id").eq("id", id).single();
  if (photo.error) throw new Error(photo.error.message);
  const others = await db
    .from("place_photos")
    .select("id, path")
    .eq("place_id", photo.data.place_id)
    .neq("id", id);
  if (others.error) throw new Error(others.error.message);
  await deletePhotos(others.data);
  const { error } = await db.from("place_photos").update({ approved: true }).eq("id", id);
  if (error) throw new Error(error.message);
}
