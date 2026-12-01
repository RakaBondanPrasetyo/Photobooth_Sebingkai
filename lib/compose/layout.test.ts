import { describe, expect, it } from "vitest";
import { LAYOUTS } from "@/lib/booth/options";
import { coverCrop, type Rect, stripGeometry } from "./layout";

const inside = (r: Rect, w: number, h: number) => r.x >= 0 && r.y >= 0 && r.x + r.w <= w && r.y + r.h <= h;
const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe("stripGeometry", () => {
  it("prints the classic strip at 600×1800 (2×6 in, 300 dpi)", () => {
    const g = stripGeometry("1x4");
    expect([g.width, g.height]).toEqual([600, 1800]);
    expect(g.width / g.inches.w).toBe(300);
    expect(g.height / g.inches.h).toBe(300);
  });

  it("has one slot per pose, inside the strip, never overlapping", () => {
    for (const layout of LAYOUTS) {
      const g = stripGeometry(layout.id);
      expect(g.slots).toHaveLength(layout.poses);
      for (const [i, s] of g.slots.entries()) {
        expect(inside(s, g.width, g.height)).toBe(true);
        for (const t of g.slots.slice(i + 1)) expect(overlap(s, t)).toBe(false);
      }
      const lastSlot = g.slots[g.slots.length - 1];
      expect(g.caption.y).toBeGreaterThan(lastSlot.y + lastSlot.h);
      expect(g.date.y).toBeLessThan(g.height);
    }
  });

  it("keeps 300 dpi for the 2×2 card", () => {
    const g = stripGeometry("2x2");
    expect(g.width / g.inches.w).toBe(300);
  });
});

describe("coverCrop", () => {
  it("crops the sides of a wide frame for a narrower slot", () => {
    const c = coverCrop(1600, 900, { w: 400, h: 300 });
    expect(c.h).toBe(900);
    expect(c.w).toBe(1200);
    expect(c.x).toBe(200);
  });
});
