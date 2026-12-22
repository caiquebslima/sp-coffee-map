import { describe, expect, it } from "vitest";
import { slugify, uniqueSlug } from "@/lib/text";
import { parseCoordinates } from "@/lib/geo";
import { networkOf } from "@/lib/net";
import { filterPlaces, isHot, mapsLink } from "@/lib/filter";
import { fetchAll } from "@/lib/paging";
import { toImportRows } from "@/lib/import";
import { safeNext } from "@/lib/auth/safe-next";

describe("slugs", () => {
  it("strips accents and punctuation", () => {
    expect(slugify("Takkø Café · Vila Buarque")).toBe("takko-cafe-vila-buarque");
    expect(slugify("89ºC Coffee & Co")).toBe("89oc-coffee-co");
  });
  it("adds -2, -3 on collision", () => {
    expect(uniqueSlug("Brim", new Set(["brim", "brim-2"]))).toBe("brim-3");
    expect(uniqueSlug("☕", new Set())).toBe("cafe");
  });
});

describe("coordinates", () => {
  it("reads what Google Maps copies", () => {
    expect(parseCoordinates(" -23.5580, -46.6868 ")).toEqual({ lat: -23.558, lng: -46.6868 });
  });
  it("rejects swapped or malformed pairs", () => {
    expect(parseCoordinates("-46.6868, -23.5580")).toBeNull();
    expect(parseCoordinates("Rua X, 1")).toBeNull();
  });
});

describe("network", () => {
  it("keeps IPv4 whole and IPv6 to /64", () => {
    expect(networkOf("203.0.113.7")).toBe("203.0.113.7");
    expect(networkOf("::ffff:203.0.113.7")).toBe("203.0.113.7");
    expect(networkOf("2001:db8:1:2:aaaa::1")).toBe(
      networkOf("2001:0DB8:0001:0002:ffff:ffff:ffff:ffff"),
    );
    expect(networkOf("2001:db8::1")).toBe("2001:db8:0:0");
    expect(networkOf("2001:db8:1:3::1")).not.toBe(networkOf("2001:db8:1:2::1"));
  });
});

describe("filtering", () => {
  const places = [{ badges: ["matcha", "wifi"] }, { badges: ["matcha"] }];
  it("requires every selected chip", () => {
    expect(filterPlaces(places, [])).toHaveLength(2);
    expect(filterPlaces(places, ["matcha", "wifi"])).toEqual([places[0]]);
  });
  it("builds a search link only when none was pasted", () => {
    expect(mapsLink({ brand: "Brim", address: "Av. São Luís, 84", mapsUrl: null })).toContain(
      "query=Brim%20Av.%20S%C3%A3o%20Lu%C3%ADs%2C%2084",
    );
    expect(mapsLink({ brand: "Brim", address: null, mapsUrl: "https://maps.app.goo.gl/x" })).toBe(
      "https://maps.app.goo.gl/x",
    );
  });
});

describe("em alta", () => {
  it("needs more than 5 recent reviews", () => {
    expect(isHot(5)).toBe(false);
    expect(isHot(6)).toBe(true);
  });
});

describe("paging", () => {
  it("reads past one page", async () => {
    const all = Array.from({ length: 5 }, (_, i) => i);
    const rows = await fetchAll(
      async (from, to) => ({ data: all.slice(from, to + 1), error: null }),
      2,
    );
    expect(rows).toEqual(all);
  });
  it("throws on error", async () => {
    await expect(fetchAll(async () => ({ data: null, error: { message: "x" } }))).rejects.toThrow(
      "x",
    );
  });
});

describe("list import", () => {
  const row = {
    marca: "Brim",
    unidade: "",
    endereco: "Av. São Luís, 84",
    lat: "-23.5",
    lng: "-46.6",
    instagram: "https://www.instagram.com/brim_sp/",
    franquia: "nao",
  };
  it("publishes complete rows and drafts the rest", () => {
    const [ok, draft] = toImportRows([row, { ...row, unidade: "X", lat: "", lng: "" }]);
    expect(ok).toMatchObject({
      status: "published",
      importKey: "Brim|",
      franchise: false,
      lat: -23.5,
    });
    expect(draft).toMatchObject({ status: "draft", lat: null, lng: null });
  });
  it("stops on a repeated key", () => {
    expect(() => toImportRows([row, row])).toThrow("Brim|");
  });
});

describe("login redirect", () => {
  it("stays on this site", () => {
    expect(safeNext("//evil.example")).toBe("/admin");
    for (const next of ["/.//evil.example", "/..//evil.example", "/%2e//evil.example"])
      expect(safeNext(next)).toBe("/admin");
    expect(safeNext("/admin?q=1")).toBe("/admin?q=1");
  });
});
