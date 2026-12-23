import { createHmac } from "node:crypto";
import { z } from "zod";
import { networkOf } from "@/lib/net";
import { slugify } from "@/lib/text";

// The ceiling only bounds the request; there are far fewer tags than this.
const tags = z.array(z.string().max(40)).max(100);
/** A typed item: words only (no links or markup), tidied up. */
export const dishName = z
  .string()
  .transform((s) => s.trim().replace(/\s+/g, " "))
  .pipe(
    z
      .string()
      .min(2)
      .max(40)
      .regex(/^[\p{L}\p{N} '&-]+$/u),
  )
  .refine((s) => slugify(s) !== "")
  .transform((s) => s.charAt(0).toUpperCase() + s.slice(1));

/** What a visitor says about a café: at least one thing liked, nothing twice. */
export const picks = z
  .object({
    liked: tags,
    improve: tags,
    dishes: z.array(dishName).max(3).default([]),
  })
  .transform((r) => {
    // One per name; a name that is already a picked chip is that chip.
    const byName = new Map<string, string>();
    for (const label of r.dishes) {
      const slug = slugify(label);
      if (!r.liked.includes(slug) && !byName.has(slug)) byName.set(slug, label);
    }
    return { ...r, dishes: [...byName].map(([slug, label]) => ({ slug, label })) };
  })
  .refine((r) => {
    const liked = r.liked.length + r.dishes.length;
    const all = [...r.liked, ...r.improve, ...r.dishes.map((d) => d.slug)];
    return liked >= 1 && new Set(all).size === all.length;
  });

const schema = z.object({ placeId: z.uuid(), token: z.string().max(4096) }).and(picks);

export type ReviewInput = z.input<typeof schema>;
export type ReviewResult = "ok" | "duplicate" | "rate_limited" | "invalid" | "captcha" | "error";

type SaveArgs = {
  p_place: string;
  p_place_hash: string;
  p_net_hash: string;
  p_liked: string[];
  p_improve: string[];
  p_dishes: { slug: string; label: string }[];
};

export type ReviewContext = {
  ip: string | null;
  secret: string;
  verify: (token: string, ip: string | null) => Promise<boolean>;
  save: (args: SaveArgs) => PromiseLike<{ data: string | null; error: unknown }>;
};

export async function handleReview(input: unknown, ctx: ReviewContext): Promise<ReviewResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return "invalid";
  const { placeId, liked, improve, dishes, token } = parsed.data;
  if (!ctx.secret) return "error";
  if (!(await ctx.verify(token, ctx.ip).catch(() => false))) return "captcha";

  const network = networkOf(ctx.ip ?? "unknown");
  const hash = (text: string) => createHmac("sha256", ctx.secret).update(text).digest("hex");
  const { data, error } = await ctx.save({
    p_place: placeId,
    p_place_hash: hash(`place:${placeId}:${network}`),
    p_net_hash: hash(`net:${network}`),
    p_liked: liked,
    p_improve: improve,
    p_dishes: dishes,
  });
  if (error || !data) return "error";
  return data as ReviewResult;
}
