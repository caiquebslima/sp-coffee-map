"use server";

import { headers } from "next/headers";
import { handleSuggestion, type SuggestionInput, type SuggestionResult } from "@/lib/suggestion";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyTurnstile } from "@/lib/turnstile";

export async function sendSuggestion(input: SuggestionInput): Promise<SuggestionResult> {
  // Vercel overwrites x-forwarded-for, so a visitor can't fake it there.
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || null;
  return handleSuggestion(input, {
    ip,
    secret: process.env.REVIEW_HASH_SECRET ?? "",
    verify: verifyTurnstile,
    save: (args) => createAdminClient().rpc("save_suggestion", args),
  });
}
