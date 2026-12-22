import { describe, expect, it } from "vitest";
import { proximityTour, stepTour } from "@/lib/tour";

const points = [
  { id: "far", x: 10, y: 0 },
  { id: "west", x: 0, y: 0 },
  { id: "near", x: 1, y: 0 },
];

describe("café tour", () => {
  it("walks to the nearest one and wraps around", () => {
    const tour = proximityTour(points);
    expect(tour).toEqual(["west", "near", "far"]);
    expect(stepTour(tour, "far", 1)).toBe("west");
    expect(stepTour(tour, "west", -1)).toBe("far");
    expect(stepTour(["west"], "west", 1)).toBeNull();
  });
});
