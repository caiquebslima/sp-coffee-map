import { describe, expect, it } from "vitest";
import { addList, parseLists, removeList, toggleIn, toggleVisited, WANT } from "@/lib/lists";

describe("lists", () => {
  const empty = parseLists(null);
  it("starts with Quero ir only", () => {
    expect(empty).toEqual({ lists: [{ name: WANT, places: [] }], visited: [] });
  });
  it("adds and removes a café", () => {
    const one = toggleIn(empty, WANT, "brim");
    expect(one.lists[0].places).toEqual(["brim"]);
    expect(toggleIn(one, WANT, "brim").lists[0].places).toEqual([]);
  });
  it("keeps a visited café on its lists", () => {
    const d = toggleVisited(toggleIn(empty, WANT, "brim"), "brim");
    expect(d.visited).toEqual(["brim"]);
    expect(d.lists[0].places).toEqual(["brim"]);
  });
  it("creates named lists once, and never removes Quero ir", () => {
    const d = addList(addList(empty, "  Favoritos "), "favoritos");
    expect(d.lists.map((l) => l.name)).toEqual([WANT, "Favoritos"]);
    expect(addList(d, "   ")).toBe(d);
    expect(addList(d, "já fui")).toBe(d); // taken by the visited mark
    expect(removeList(d, "Favoritos").lists).toHaveLength(1);
    expect(removeList(d, WANT).lists).toHaveLength(2);
  });
  it("survives broken or foreign storage", () => {
    for (const raw of ["x", "{}", '{"lists":1}', '{"lists":[{"name":1}],"visited":[]}'])
      expect(parseLists(raw)).toEqual(empty);
  });
});
