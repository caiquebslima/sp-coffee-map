import { describe, expect, it } from "vitest";
import { statusAfterSave } from "@/lib/admin";

const at = { lat: -23.55, lng: -46.63 };

describe("publishing when the pin is added", () => {
  it("publishes a draft that just got its coordinates", () => {
    expect(statusAfterSave("draft", false, at, "Rua A, 1")).toBe("published");
  });
  it("leaves a draft alone without an address, or if it already had a pin", () => {
    expect(statusAfterSave("draft", false, at, null)).toBe("draft");
    expect(statusAfterSave("draft", false, null, "Rua A, 1")).toBe("draft");
    expect(statusAfterSave("draft", true, at, "Rua A, 1")).toBe("draft");
  });
  it("never reopens a closed café", () => {
    expect(statusAfterSave("closed", false, at, "Rua A, 1")).toBe("closed");
  });
});
