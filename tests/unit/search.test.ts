import { describe, expect, it } from "vitest";
import { searchPlaces } from "@/lib/search";

const place = (brand: string, unit: string | null = null) => ({
  brand,
  unit,
  neighborhood: null,
});
const places = [place("Coffee Lab", "Pinheiros"), place("Zé Latte"), place("Café Zinn")];

describe("search by name", () => {
  it("ignores accents, case and word order", () => {
    expect(searchPlaces(places, "ze lat")).toEqual([places[1]]);
    expect(searchPlaces(places, "pinheiros COFFEE")).toEqual([places[0]]);
  });
  it("lists names that start with the words first", () => {
    const two = [place("Outro Café"), place("Café Zinn")];
    expect(searchPlaces(two, "cafe")).toEqual([two[1], two[0]]);
  });
  it("finds a café by its specialty", () => {
    const adara = { ...place("Adara"), dishes: ["tuna-melt"] };
    const dishes = [{ slug: "tuna-melt", label: "Tuna Melt" }];
    expect(searchPlaces([places[0], adara], "tuna", dishes)).toEqual([adara]);
  });
  it("needs two letters", () => {
    expect(searchPlaces(places, " c ")).toEqual([]);
  });
});
