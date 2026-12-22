import { randomUUID } from "node:crypto";
import sharp from "sharp";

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
