import { beforeAll, describe, expect, it } from "vitest";
import { savePlace } from "@/lib/admin";
import { anon, insertPlace, ok, resetTables, service, signedIn } from "./helpers";

let place: Awaited<ReturnType<typeof insertPlace>>;
beforeAll(async () => {
  await resetTables();
  place = await insertPlace();
});

const review = {
  p_place: "00000000-0000-0000-0000-000000000000",
  p_place_hash: "a",
  p_net_hash: "n",
  p_liked: ["matcha"],
  p_improve: [],
};

describe("access", () => {
  it.each([
    ["visitor", async () => anon()],
    ["signed-in non-admin", () => signedIn("someone@example.com")],
  ])("%s cannot save reviews, read them, or write places", async (_, who) => {
    const db = await who();
    expect((await db.rpc("save_review", review)).error).not.toBeNull();
    expect((await db.from("reviews").select()).data ?? []).toEqual([]);
    expect((await db.from("submission_log").select()).error).not.toBeNull();
    await db.from("places").update({ address: "x" }).eq("id", place.id);
    const now = ok(await service().from("places").select("address").eq("id", place.id).single());
    expect(now.address).toBe("Rua A, 1");
  });

  it("lets an admin edit, but not publish an incomplete place", async () => {
    const db = await signedIn("admin@example.com", true);
    ok(await db.from("places").update({ address: "Rua B, 2" }).eq("id", place.id));
    const refused = await db.from("places").update({ lat: null }).eq("id", place.id);
    expect(refused.error).not.toBeNull();
  });
});

describe("admin form", () => {
  it("adds a café with its own slug and refuses publishing without a pin", async () => {
    const db = await signedIn("admin@example.com", true);
    const form = {
      id: "",
      brand: "Novo Café",
      franchise: false,
      unit: "",
      neighborhood: "",
      address: "Rua C, 3",
      instagram: "",
      maps_url: "",
      coordinates: "",
      status: "published",
      tags: [],
    };
    expect(await savePlace(db, form)).toContain("coordenadas");
    expect(await savePlace(db, { ...form, status: "draft" })).toBeNull();
    expect(await savePlace(db, { ...form, brand: "Novo Cafe", status: "draft" })).toBeNull();
    const rows = ok(
      await service().from("places").select("slug").like("slug", "novo%").order("slug"),
    );
    expect(rows.map((r) => r.slug)).toEqual(["novo-cafe", "novo-cafe-2"]);
  });
});
