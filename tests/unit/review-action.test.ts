import { describe, expect, it, vi } from "vitest";
import { handleReview } from "@/lib/review";

const input = {
  placeId: "3f0c6c1e-9d2a-4a5e-8f55-0b7e5a2d9c11",
  liked: ["matcha"],
  improve: [],
  token: "t",
};
const ctx = (over = {}) => ({
  ip: "203.0.113.7",
  secret: "s",
  verify: vi.fn(async () => true),
  save: vi.fn<(args: unknown) => Promise<{ data: string; error: null }>>(async () => ({ data: "ok", error: null })),
  ...over,
});

describe("review action", () => {
  it("saves with two different hashes", async () => {
    const c = ctx();
    expect(await handleReview(input, c)).toBe("ok");
    const args = c.save.mock.calls[0][0] as { p_place_hash: string; p_net_hash: string };
    expect(args.p_place_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(args.p_place_hash).not.toBe(args.p_net_hash);
  });
  it.each([
    { liked: [] },
    { liked: ["a", "b", "c", "d", "e", "f"] },
    { improve: ["matcha"] },
    { placeId: "x" },
  ])("rejects %o before the spam check", async (over) => {
    const c = ctx();
    expect(await handleReview({ ...input, ...over }, c)).toBe("invalid");
    expect(c.verify).not.toHaveBeenCalled();
  });
  it("saves nothing when the spam check fails or throws", async () => {
    for (const verify of [async () => false, async () => Promise.reject(new Error("timeout"))]) {
      const c = ctx({ verify });
      expect(await handleReview(input, c)).toBe("captcha");
      expect(c.save).not.toHaveBeenCalled();
    }
  });
  it("reports a database failure", async () => {
    const save = async () => ({ data: null, error: { message: "down" } });
    expect(await handleReview(input, ctx({ save }))).toBe("error");
    expect(await handleReview(input, ctx({ secret: "" }))).toBe("error");
  });
});
