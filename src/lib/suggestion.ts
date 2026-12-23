import { createHmac } from "node:crypto";
import { z } from "zod";
import { networkOf } from "@/lib/net";
import { picks } from "@/lib/review";

/** One line of plain text: no markup, no links. */
const text = (min: number, max: number) =>
  z
    .string()
    .transform((s) => s.trim().replace(/\s+/g, " "))
    .pipe(z.string().min(min).max(max))
    .refine((s) => !/[<>{}]|https?:|www\./i.test(s));

const schema = z
  .object({ name: text(2, 80), address: text(5, 160), token: z.string().max(4096) })
  .and(picks);

export type SuggestionInput = z.input<typeof schema>;
export type SuggestionResult =
  "ok" | "duplicate" | "rate_limited" | "invalid" | "captcha" | "error";

export type SuggestionContext = {
  ip: string | null;
  secret: string;
  verify: (token: string, ip: string | null) => Promise<boolean>;
  save: (args: {
    p_name: string;
    p_address: string;
    p_net_hash: string;
    p_liked: string[];
    p_improve: string[];
    p_dishes: { slug: string; label: string }[];
  }) => PromiseLike<{ data: string | null; error: unknown }>;
};

export async function handleSuggestion(
  input: unknown,
  ctx: SuggestionContext,
): Promise<SuggestionResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return "invalid";
  const { name, address, token, liked, improve, dishes } = parsed.data;
  if (!ctx.secret) return "error";
  if (!(await ctx.verify(token, ctx.ip).catch(() => false))) return "captcha";

  // The same hash as reviews, so both count towards one limit.
  const net = createHmac("sha256", ctx.secret).update(`net:${networkOf(ctx.ip ?? "unknown")}`);
  const { data, error } = await ctx.save({
    p_name: name,
    p_address: address,
    p_net_hash: net.digest("hex"),
    p_liked: liked,
    p_improve: improve,
    p_dishes: dishes,
  });
  if (error || !data) return "error";
  return data as SuggestionResult;
}
