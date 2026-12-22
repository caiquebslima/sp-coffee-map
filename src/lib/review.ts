import { createHmac } from "node:crypto";
import { z } from "zod";
import { networkOf } from "@/lib/net";

const tags = z.array(z.string().max(40)).max(5);
const schema = z
  .object({
    placeId: z.uuid(),
    liked: tags.min(1),
    improve: tags,
    token: z.string().max(4096),
  })
  .refine((r) => new Set([...r.liked, ...r.improve]).size === r.liked.length + r.improve.length);

export type ReviewInput = z.input<typeof schema>;
export type ReviewResult =
  "ok" | "duplicate" | "rate_limited" | "invalid" | "captcha" | "error";

type SaveArgs = {
  p_place: string;
  p_place_hash: string;
  p_net_hash: string;
  p_liked: string[];
  p_improve: string[];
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
  const { placeId, liked, improve, token } = parsed.data;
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
  });
  if (error || !data) return "error";
  return data as ReviewResult;
}
