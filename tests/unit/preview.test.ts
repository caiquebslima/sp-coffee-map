import { describe, expect, it } from "vitest";
import { previewFor } from "@/lib/preview";

const place = {
  brand: "KOF",
  unit: "Pinheiros",
  address: "Rua Cunha Gago, 635",
  badges: [],
  likes: {},
};
const tags = ["latte", "wifi", "matcha", "doces"].map((slug) => ({
  slug,
  label: slug.toUpperCase(),
}));

describe("link preview", () => {
  it("names the café and its address", () => {
    expect(previewFor(place, tags)).toEqual({
      title: "KOF · Pinheiros",
      description: "Rua Cunha Gago, 635",
    });
  });
  it("adds the three most liked things, badges included", () => {
    const liked = {
      ...place,
      unit: null,
      badges: ["matcha"],
      likes: { wifi: 5, latte: 9, doces: 1 },
    };
    expect(previewFor(liked, tags)).toEqual({
      title: "KOF",
      description: "Rua Cunha Gago, 635 · O que gostaram: LATTE, WIFI, DOCES",
    });
  });
});
