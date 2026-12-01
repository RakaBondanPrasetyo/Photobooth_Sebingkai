import { describe, expect, it } from "vitest";
import { FRAMES, filterFrames, frameNeighbours } from "./catalog";

describe("frame catalog", () => {
  it("matches the Figma library counts: 12 frames, 6 premium, 6 free", () => {
    expect(FRAMES).toHaveLength(12);
    expect(filterFrames("premium")).toHaveLength(6);
    expect(filterFrames("free")).toHaveLength(6);
  });

  it("has unique slugs", () => {
    expect(new Set(FRAMES.map((f) => f.slug)).size).toBe(FRAMES.length);
  });

  it("filters by category", () => {
    expect(filterFrames("celebration").map((f) => f.name)).toEqual(["Prom Night", "Confetti Birthday"]);
    expect(filterFrames("seasonal").map((f) => f.name)).toEqual(["Ketupat Lebaran"]);
  });

  it("navigates within a group and wraps around (1 / 6)", () => {
    expect(frameNeighbours("retro-film")).toEqual({
      index: 0,
      total: 6,
      prev: "polaroid-classic",
      next: "ketupat-lebaran",
    });
    expect(frameNeighbours("mauve")?.next).toBe("curtain-red");
    expect(frameNeighbours("nope")).toBeNull();
  });
});
