import { describe, expect, it } from "vitest";
import { persistenceFor, scrub } from "@/lib/track";

describe("analytics", () => {
  it("drops everything after # (a friend's location and name) from every address", () => {
    const link = "https://x.app/?cafe=brim#amigo=-23.561,-46.656&nome=Ana";
    const event = {
      event: "$pageview",
      properties: { $current_url: link, $session_entry_url: link, n: 1 },
      $set_once: { $initial_current_url: link },
    };
    const sent = scrub(event);
    expect(JSON.stringify(sent)).not.toMatch(/amigo|Ana/);
    expect(sent.properties).toMatchObject({ $current_url: "https://x.app/?cafe=brim", n: 1 });
    expect(sent.properties).toHaveProperty("$ip", null);
  });
});

describe("cookie consent", () => {
  it("keeps something on the device only after a yes", () => {
    expect(persistenceFor("yes")).toBe("localStorage+cookie");
    expect(persistenceFor("no")).toBe("memory");
    expect(persistenceFor(null)).toBe("memory");
  });
});
