import { beforeEach, describe, expect, it } from "vitest";
import { importPlaces } from "@/lib/import";
import { applyLocations } from "@/lib/locations";
import { ok, resetTables, service } from "./helpers";

const row = {
  marca: "Brim",
  unidade: "",
  endereco: "Av. São Luís, 84",
  lat: "",
  lng: "",
  instagram: "",
  franquia: "nao",
};
beforeEach(resetTables);

describe("import and bulk coordinates", () => {
  it("adds nothing on a rerun and keeps admin edits", async () => {
    const db = service();
    await importPlaces(db, [row]);
    ok(await db.from("places").update({ address: "Outra, 1" }).eq("slug", "brim"));
    expect(await importPlaces(db, [row])).toEqual([]);
    expect(ok(await db.from("places").select("address")).map((p) => p.address)).toEqual([
      "Outra, 1",
    ]);
  });

  it("fills only empty fields unless told to overwrite", async () => {
    const db = service();
    await importPlaces(db, [row]);
    const at = (coordenadas: string) => ({ brim: { coordenadas }, x: {} });
    expect((await applyLocations(db, at("-23.5, -46.6"))).problems).toEqual(["x: não encontrado"]);
    await applyLocations(db, at("-23.9, -46.9"));
    expect(ok(await db.from("places").select("lat").single()).lat).toBe(-23.5);
    await applyLocations(db, at("-23.9, -46.9"), true);
    expect(ok(await db.from("places").select("lat").single()).lat).toBe(-23.9);
  });
});
