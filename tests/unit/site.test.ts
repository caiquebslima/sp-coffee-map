import { describe, expect, it } from "vitest";
import type { Place } from "@/lib/places";
import { cafeJsonLd, siteUrl } from "@/lib/site";

const place = {
  slug: "brim",
  brand: "Brim </script>",
  unit: null,
  address: "Rua A, 1",
  lat: -23.5,
  lng: -46.6,
  instagram: null,
  photo: null,
} as Place;

describe("cafeJsonLd", () => {
  it("describes the café and can't end the script tag", () => {
    const json = cafeJsonLd(place, "https://maps.example/brim");
    expect(json).not.toContain("<");
    expect(JSON.parse(json)).toMatchObject({ name: "Brim </script>", "@type": "CafeOrCoffeeShop" });
    expect(JSON.parse(json)).not.toHaveProperty("sameAs");
  });
});

describe("siteUrl", () => {
  it("accepts an address typed without https or with a slash", () => {
    expect(siteUrl("cafe.example")).toBe("https://cafe.example");
    expect(siteUrl(" https://cafe.example/ ")).toBe("https://cafe.example");
    expect(siteUrl('"https://cafe.example"')).toBe("https://cafe.example");
  });
  it("falls back when empty or unreadable", () => {
    for (const bad of [undefined, "", "https://<project>.vercel.app"])
      expect(siteUrl(bad)).toBe("https://boraumcafe.vercel.app");
  });
});
