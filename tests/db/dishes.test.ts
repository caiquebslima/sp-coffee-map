import { beforeEach, describe, expect, it } from "vitest";
import { anon, insertPlace, ok, resetTables, service, signedIn } from "./helpers";

const send = async (place: string, hash: string) =>
  ok(
    await service().rpc("save_review", {
      p_place: place,
      p_place_hash: hash,
      p_net_hash: hash,
      p_liked: [],
      p_improve: [],
      p_dishes: [{ slug: "tuna-melt", label: "Tuna melt" }],
    }),
  );

beforeEach(resetTables);

describe("typed items", () => {
  it("stay hidden until an admin approves them", async () => {
    const place = await insertPlace();
    expect(await send(place.id, "a")).toBe("ok");

    const seen = async () => ok(await anon().from("tags").select("slug").eq("kind", "prato"));
    const counts = async () =>
      ok(await anon().rpc("place_badges")).find((b) => b.place_id === place.id)!.liked_counts;
    expect(await seen()).toEqual([]);
    expect(await counts()).toEqual({});

    await anon().from("tags").update({ active: true }).eq("slug", "tuna-melt");
    expect(await seen()).toEqual([]);

    const admin = await signedIn("admin@example.com", true);
    ok(await admin.from("tags").update({ active: true }).eq("slug", "tuna-melt"));
    expect(await seen()).toEqual([{ slug: "tuna-melt" }]);
    expect(await counts()).toEqual({ "tuna-melt": 1 });
  });
});
