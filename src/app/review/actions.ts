"use server";

import { headers } from "next/headers";
import { revalidateAll } from "@/lib/revalidate";
import { handleReview, type ReviewInput, type ReviewResult } from "@/lib/review";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyTurnstile } from "@/lib/turnstile";

export async function sendReview(input: ReviewInput): Promise<ReviewResult> {
  // Vercel overwrites x-forwarded-for, so a visitor can't fake it there.
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || null;
  const result = await handleReview(input, {
    ip,
    secret: process.env.REVIEW_HASH_SECRET ?? "",
    verify: verifyTurnstile,
    save: (args) => createAdminClient().rpc("save_review", args),
  });
  if (result === "ok") revalidateAll();
  return result;
}
