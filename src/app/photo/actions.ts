"use server";

import { headers } from "next/headers";
import { handlePhoto, type PhotoResult } from "@/lib/photo";
import { removePhotos, uploadPhoto } from "@/lib/photo-store";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyTurnstile } from "@/lib/turnstile";

export async function sendPhoto(form: FormData): Promise<PhotoResult> {
  // Vercel overwrites x-forwarded-for, so a visitor can't fake it there.
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || null;
  return handlePhoto(form, {
    ip,
    secret: process.env.REVIEW_HASH_SECRET ?? "",
    verify: verifyTurnstile,
    upload: uploadPhoto,
    remove: (path) => removePhotos([path]),
    gate: (args) => createAdminClient().rpc("photo_gate", args),
    save: (args) => createAdminClient().rpc("save_photo", args),
  });
}
