import { describe, expect, it, vi } from "vitest";
import { handleSuggestion } from "@/lib/suggestion";

const input = {
  name: "  Café   do Zé ",
  address: "Rua Augusta, 1.200 - loja 3",
  token: "t",
  liked: ["chas"],
  improve: [],
};
const ctx = (over = {}) => ({
  ip: "203.0.113.7",
  secret: "s",
  verify: vi.fn(async () => true),
  save: vi.fn<(args: unknown) => Promise<{ data: string; error: null }>>(async () => ({
    data: "ok",
    error: null,
  })),
  ...over,
});

describe("suggestion action", () => {
  it("tidies the text and sends a network hash", async () => {
    const c = ctx();
    expect(await handleSuggestion(input, c)).toBe("ok");
    expect(c.save.mock.calls[0][0]).toMatchObject({
      p_name: "Café do Zé",
      p_address: "Rua Augusta, 1.200 - loja 3",
      p_net_hash: expect.stringMatching(/^[0-9a-f]{64}$/),
      p_liked: ["chas"],
    });
  });
  it.each([
    { liked: [] },
    { name: "a" },
    { name: "x".repeat(81) },
    { address: "Rua" },
    { name: "<script>" },
    { address: "veja www.spam.com" },
    { address: "https://spam.com" },
  ])("rejects %o", async (over) => {
    const c = ctx();
    expect(await handleSuggestion({ ...input, ...over }, c)).toBe("invalid");
    expect(c.save).not.toHaveBeenCalled();
  });
  it("needs the robot check", async () => {
    const c = ctx({ verify: vi.fn(async () => false) });
    expect(await handleSuggestion(input, c)).toBe("captcha");
  });
});
