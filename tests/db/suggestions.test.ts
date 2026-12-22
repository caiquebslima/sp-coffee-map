import { beforeEach, describe, expect, it } from "vitest";
import { anon, ok, resetTables, service, signedIn } from "./helpers";

const send = async (name: string) =>
  ok(
    await service().rpc("save_suggestion", {
      p_name: name,
      p_address: "Rua Augusta, 1",
      p_net_hash: "n",
    }),
  );

beforeEach(resetTables);

describe("café suggestions", () => {
  it("are readable by admins only, once per café", async () => {
    expect(await send("Café do Zé")).toBe("ok");
    expect(await send("café do zé")).toBe("duplicate");
    expect((await anon().from("place_suggestions").select("name")).error).not.toBeNull();
    const user = await signedIn("someone@example.com", false);
    expect(ok(await user.from("place_suggestions").select("name"))).toEqual([]);
    const admin = await signedIn("admin@example.com", true);
    expect(ok(await admin.from("place_suggestions").select("name"))).toEqual([
      { name: "Café do Zé" },
    ]);
  });
});
