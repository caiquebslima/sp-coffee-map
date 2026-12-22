import { revalidateAll } from "@/lib/revalidate";
import { secretMatches } from "@/lib/secret";
import { createAdminClient } from "@/lib/supabase/admin";

// Daily (vercel.json) and after scripts: deletes old rate-limit rows and refreshes the cache. The query
// also counts as database activity.
export async function GET(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? null;
  if (!secretMatches(token, process.env.CRON_SECRET))
    return new Response("Unauthorized", { status: 401 });
  const dayAgo = new Date(Date.now() - 24 * 3600_000).toISOString();
  const db = createAdminClient();
  for (const table of ["submission_log", "review_log"] as const) {
    const { error } = await db.from(table).delete().lt("created_at", dayAgo);
    if (error) return new Response("Database error", { status: 500 });
  }
  revalidateAll();
  return Response.json({ ok: true });
}
