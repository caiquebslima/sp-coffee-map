import { createHmac, randomUUID } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import { networkOf } from "@/lib/net";

/** The browser already shrinks photos well under this. */
const MAX_BYTES = 2_500_000;

/**
 * Checks by content that this is a JPEG, PNG or WebP, then rewrites it: upright, at most 1200 px,
 * WebP, and without metadata (no GPS). Null if it isn't a usable picture.
 */
export async function toWebp(file: unknown): Promise<Buffer | null> {
  if (!(file instanceof Blob) || !file.size || file.size > MAX_BYTES) return null;
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 30_000_000 });
    const { format } = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "")) return null;
    return await image
      .rotate()
      .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    return null;
  }
}

export const photoName = (placeId: string) => `${placeId}/${randomUUID()}.webp`;

const schema = z.object({ placeId: z.uuid(), token: z.string().max(4096) });

export type PhotoResult =
  "ok" | "taken" | "full" | "rate_limited" | "invalid" | "captcha" | "error";

export type PhotoContext = {
  ip: string | null;
  secret: string;
  verify: (token: string, ip: string | null) => Promise<boolean>;
  upload: (path: string, bytes: Buffer) => Promise<boolean>;
  remove: (path: string) => Promise<unknown>;
  /** Limits and café checks, before any work on the file. */
  gate: (args: {
    p_place: string;
    p_net_hash: string;
  }) => PromiseLike<{ data: string | null; error: unknown }>;
  save: (args: {
    p_place: string;
    p_path: string;
    p_net_hash: string;
  }) => PromiseLike<{ data: string | null; error: unknown }>;
};

/** A visitor's photo: kept only if it passes every check; it then waits for approval. */
export async function handlePhoto(form: FormData, ctx: PhotoContext): Promise<PhotoResult> {
  const parsed = schema.safeParse({ placeId: form.get("placeId"), token: form.get("token") });
  if (!parsed.success) return "invalid";
  const { placeId, token } = parsed.data;
  if (!ctx.secret) return "error";
  if (!(await ctx.verify(token, ctx.ip).catch(() => false))) return "captcha";

  const net = createHmac("sha256", ctx.secret).update(`net:${networkOf(ctx.ip ?? "unknown")}`);
  const netHash = net.digest("hex");
  const gate = await ctx.gate({ p_place: placeId, p_net_hash: netHash });
  if (gate.error || !gate.data) return "error";
  if (gate.data !== "ok") return gate.data as PhotoResult;

  const webp = await toWebp(form.get("photo"));
  if (!webp) return "invalid";
  const path = photoName(placeId);
  if (!(await ctx.upload(path, webp))) return "error";
  const { data, error } = await ctx.save({ p_place: placeId, p_path: path, p_net_hash: netHash });
  const result = error || !data ? "error" : (data as PhotoResult);
  if (result !== "ok") await ctx.remove(path).catch((e) => console.error("orphan photo", path, e));
  return result;
}
