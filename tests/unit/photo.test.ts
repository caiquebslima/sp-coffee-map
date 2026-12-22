import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import { handlePhoto, type PhotoContext, toWebp } from "@/lib/photo";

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

describe("visitor upload", () => {
  const form = async () => {
    const f = new FormData();
    f.set("placeId", "3f0c6c1e-9d2a-4a5e-8f55-0b7e5a2d9c11");
    f.set("token", "t");
    f.set("photo", await jpeg(100, 100));
    return f;
  };
  const ctx = (answer: string, verified = true, gate = "ok") => ({
    gate: vi.fn<PhotoContext["gate"]>(async () => ({ data: gate, error: null })),
    ip: "1.2.3.4",
    secret: "s",
    verify: vi.fn(async () => verified),
    upload: vi.fn(async () => true),
    remove: vi.fn(async () => {}),
    save: vi.fn<PhotoContext["save"]>(async () => ({ data: answer, error: null })),
  });

  it("stores nothing without the robot check", async () => {
    const c = ctx("ok", false);
    expect(await handlePhoto(await form(), c)).toBe("captcha");
    expect(c.upload).not.toHaveBeenCalled();
  });
  it("does no work on the file once a limit is reached", async () => {
    const c = ctx("ok", true, "rate_limited");
    expect(await handlePhoto(await form(), c)).toBe("rate_limited");
    expect(c.upload).not.toHaveBeenCalled();
  });
  it("keeps an accepted file and deletes a refused one", async () => {
    const kept = ctx("ok");
    expect(await handlePhoto(await form(), kept)).toBe("ok");
    expect(kept.remove).not.toHaveBeenCalled();
    const refused = ctx("taken");
    expect(await handlePhoto(await form(), refused)).toBe("taken");
    expect(refused.remove).toHaveBeenCalledOnce();
  });
});
