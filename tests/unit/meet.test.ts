import { describe, expect, it } from "vitest";
import { distanceKm, friendLink, meetSuggestions, parseFriend } from "@/lib/meet";

const paulista = { lat: -23.5614, lng: -46.6558 };
const se = { lat: -23.5505, lng: -46.6333 };

describe("friend link", () => {
  it("rounds to about 100 m and carries the name after #", () => {
    const link = friendLink("https://x.app", { lat: -23.561412, lng: -46.655881 }, " Caíque ");
    expect(link.startsWith("https://x.app/#amigo=")).toBe(true);
    expect(parseFriend(new URL(link).hash)).toEqual({ lat: -23.561, lng: -46.656, name: "Caíque" });
  });
  it("ignores bad or missing data and caps the name", () => {
    for (const hash of ["", "#x=1", "#amigo=abc", "#amigo=48.8,2.3"])
      expect(parseFriend(hash)).toBeNull();
    expect(parseFriend("#amigo=-23.5,-46.6")!.name).toBe("Seu amigo");
    expect(parseFriend(`#amigo=-23.5,-46.6&nome=${"a".repeat(99)}`)!.name).toHaveLength(30);
  });
});

describe("meeting", () => {
  it("measures in km", () => {
    expect(distanceKm(paulista, se)).toBeGreaterThan(2);
    expect(distanceKm(paulista, se)).toBeLessThan(3);
  });
  it("puts first the café whose longer trip is shortest", () => {
    const middle = { id: "middle", lat: -23.556, lng: -46.6445 };
    const mine = { id: "mine", ...paulista };
    const far = { id: "far", lat: -23.65, lng: -46.7 };
    const best = meetSuggestions([far, mine, middle], paulista, se, 2);
    expect(best.map((b) => b.place.id)).toEqual(["middle", "mine"]);
    expect(best[1].mine).toBe(0);
  });
});
