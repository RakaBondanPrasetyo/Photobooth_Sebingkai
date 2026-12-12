import { describe, expect, it } from "vitest";
import type { WallItem } from "@/lib/api/types";
import { isSampleItem, SAMPLE_WALL, wallLabel } from "./source";

const item = (over: Partial<WallItem>): WallItem => ({
  id: "wall_x",
  imageUrl: "blob:x",
  caption: "",
  approvedAt: "2026-12-10T08:00:00Z",
  ...over,
});

describe("wallLabel", () => {
  it("prefers the name, then the caption, then the day", () => {
    expect(wallLabel(item({ handle: "Raka", caption: "dua kota" }))).toBe("Raka");
    expect(wallLabel(item({ handle: "  ", caption: "dua kota" }))).toBe("dua kota");
    expect(wallLabel(item({}))).toBe("10 dec");
  });

  it("keeps the sample captions as they were", () => {
    expect(SAMPLE_WALL.map(wallLabel)).toEqual(SAMPLE_WALL.map((s) => s.caption));
  });
});

describe("isSampleItem", () => {
  it("tells our samples from real strips", () => {
    expect(SAMPLE_WALL.every(isSampleItem)).toBe(true);
    expect(isSampleItem(item({}))).toBe(false);
  });
});
