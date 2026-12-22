import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { toWebp } from "@/lib/photo";

const jpeg = async (width: number, height: number) => {
  const bytes = await sharp({ create: { width, height, channels: 3, background: "#864" } })
    .jpeg()
    .withExif({ IFD0: { Copyright: "segredo" } })
    .toBuffer();
  return new Blob([new Uint8Array(bytes)]);
};

describe("photo conversion", () => {
  it("shrinks to WebP and drops metadata", async () => {
    const meta = await sharp((await toWebp(await jpeg(2400, 1200)))!).metadata();
    expect(meta).toMatchObject({ format: "webp", width: 1200, height: 600 });
    expect(meta.exif).toBeUndefined();
  });
  it("refuses what isn't a JPEG, PNG or WebP, whatever it is called", async () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>';
    expect(await toWebp(new Blob([svg], { type: "image/jpeg" }))).toBeNull();
    expect(await toWebp(new Blob(["texto"]))).toBeNull();
    expect(await toWebp("foto.jpg")).toBeNull();
    expect(await toWebp(new Blob([new Uint8Array(3_000_000)]))).toBeNull();
  });
});
