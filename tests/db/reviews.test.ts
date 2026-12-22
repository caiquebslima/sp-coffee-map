import { beforeEach, describe, expect, it } from "vitest";
import { anon, insertPlace, ok, resetTables, service } from "./helpers";

const save = async (
  place: string,
  hash: string,
  net: string,
  liked = ["matcha"],
  improve: string[] = [],
) =>
  ok(
    await service().rpc("save_review", {
      p_place: place,
      p_place_hash: hash,
      p_net_hash: net,
      p_liked: liked,
      p_improve: improve,
    }),
  );

const badges = async (place: string) =>
  ok(await anon().rpc("place_badges")).find((b) => b.place_id === place)!;

/** Backdated rows: the function itself always stamps today. */
async function past(place: string, hash: string, day: string) {
  const db = service();
  const tag = ok(await db.from("tags").select("id").eq("slug", "wifi").single());
  const review = ok(
    await db.from("reviews").insert({ place_id: place, place_hash: hash, day }).select().single(),
  );
  ok(await db.from("review_tags").insert({ review_id: review.id, tag_id: tag.id, kind: "liked" }));
}

beforeEach(resetTables);

describe("save_review", () => {
  it("allows one per place, network and day", async () => {
    const place = await insertPlace();
    expect(await save(place.id, "a", "n")).toBe("ok");
    expect(await save(place.id, "a", "n")).toBe("duplicate");
  });

  it("stops the 11th in an hour, also in parallel", async () => {
    const places = await Promise.all(Array.from({ length: 12 }, insertPlace));
    const results = await Promise.all(places.map((p) => save(p.id, "a", "n")));
    expect(results.filter((r) => r === "ok")).toHaveLength(10);
    expect(results.filter((r) => r === "rate_limited")).toHaveLength(2);
  });

  it("checks the tag limits", async () => {
    const { id } = await insertPlace();
    const six = ["matcha", "chai", "latte", "cappuccino", "coado", "doces"];
    expect(await save(id, "a", "n", [])).toBe("invalid");
    expect(await save(id, "a", "n", six)).toBe("invalid");
    expect(await save(id, "a", "n", ["matcha"], ["matcha"])).toBe("invalid");
    expect(await save(id, "a", "n", ["nope"])).toBe("invalid");
  });
});

describe("badges", () => {
  it("need 3 networks and 3 days", async () => {
    const [one, sameDay, good] = [await insertPlace(), await insertPlace(), await insertPlace()];
    for (const d of ["01", "02", "03"]) await past(one.id, "a", `2026-01-${d}`);
    for (const h of ["a", "b", "c"]) await past(sameDay.id, h, "2026-01-01");
    for (const [h, d] of [
      ["a", "01"],
      ["b", "02"],
      ["c", "03"],
    ])
      await past(good.id, h, `2026-01-${d}`);
    expect((await badges(one.id)).badges).toEqual([]);
    expect((await badges(sameDay.id)).badges).toEqual([]);
    expect(await badges(good.id)).toMatchObject({ badges: ["wifi"], liked_counts: { wifi: 3 } });
  });
});

describe("review totals", () => {
  it("counts every review, readable by visitors", async () => {
    const place = await insertPlace();
    await past(place.id, "a", "2026-01-01");
    await past(place.id, "a", "2026-01-02");
    expect(ok(await anon().rpc("review_counts"))).toEqual([
      { place_id: place.id, reviews: 2, recent: 2 },
    ]);
  });
});
