import { describe, expect, it } from "vitest";
import { inSaoPaulo, SP_CENTER } from "@/lib/geo";

describe("inSaoPaulo", () => {
  it.each([
    ["Sé", SP_CENTER, true],
    ["Santo Amaro", { lat: -23.654, lng: -46.71 }, true],
    ["Santana", { lat: -23.502, lng: -46.625 }, true],
    ["Itaquera", { lat: -23.54, lng: -46.456 }, true],
    ["Campinas", { lat: -22.9056, lng: -47.0608 }, false],
    ["Santos", { lat: -23.96, lng: -46.333 }, false],
    ["Rio", { lat: -22.9068, lng: -43.1729 }, false],
  ])("%s", (_, point, inside) => expect(inSaoPaulo(point)).toBe(inside));
});
