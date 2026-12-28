import { describe, expect, it } from "vitest";
import { WIDE_CANVAS } from "@/lib/frames/schema";
import { clampSlot, detectSlots, guessLayout, slugify } from "./slots";

/** Opaque art 150 × 450 (quarter scale) with transparent holes. */
function art(holes: { x: number; y: number; w: number; h: number }[], margin = false) {
  const w = 150;
  const h = 450;
  const a = new Uint8Array(w * h).fill(255);
  const clear = (x0: number, y0: number, ww: number, hh: number) => {
    for (let y = y0; y < y0 + hh; y++) for (let x = x0; x < x0 + ww; x++) a[y * w + x] = 0;
  };
  holes.forEach((r) => clear(r.x, r.y, r.w, r.h));
  if (margin) clear(0, 0, w, 4);
  return { a, w, h };
}

describe("detectSlots", () => {
  it("finds the photo windows in reading order, in base px", () => {
    const holes = [0, 1, 2, 3].map((i) => ({ x: 10, y: 10 + i * 95, w: 130, h: 85 }));
    const { a, w, h } = art(holes.slice().reverse());
    const slots = detectSlots(a, w, h, 1);
    expect(slots).toHaveLength(4);
    expect(slots[0]).toEqual({ x: 40, y: 40, w: 520, h: 340 });
    expect(slots.map((s) => s.y)).toEqual([40, 420, 800, 1180]);
  });

  it("ignores transparent margins at the edge and specks", () => {
    const { a, w, h } = art([{ x: 20, y: 20, w: 110, h: 80 }, { x: 70, y: 300, w: 3, h: 3 }], true);
    expect(detectSlots(a, w, h, 1)).toHaveLength(1);
  });

  it("reads a 2 × 2 grid left to right", () => {
    const holes = [
      { x: 70, y: 10, w: 60, h: 60 },
      { x: 10, y: 10, w: 55, h: 60 },
      { x: 10, y: 80, w: 55, h: 60 },
      { x: 70, y: 80, w: 60, h: 60 },
    ];
    const { a, w, h } = art(holes);
    const slots = detectSlots(a, w, h, 1);
    expect(slots.map((s) => [s.x, s.y])).toEqual([[40, 40], [280, 40], [40, 320], [280, 320]]);
    expect(guessLayout(slots)).toBe("2x2");
  });
});

describe("wide 4×6 art", () => {
  it("finds the windows in the 1200 × 1800 canvas", () => {
    const [w, h] = [300, 450];
    const a = new Uint8Array(w * h).fill(255);
    for (let y = 100; y < 250; y++) for (let x = 150; x < 290; x++) a[y * w + x] = 0;
    expect(detectSlots(a, w, h, 1)).toEqual([{ x: 600, y: 400, w: 560, h: 600 }]);
  });

  it("keeps slots on the wide canvas", () => {
    expect(clampSlot({ x: 900, y: 0, w: 500, h: 400 }, WIDE_CANVAS)).toEqual({ x: 700, y: 0, w: 500, h: 400 });
  });

  it("a mixed page is 1 × N, so the layout always matches the slots", () => {
    expect(guessLayout([{ x: 0, y: 0, w: 500, h: 500 }, { x: 600, y: 0, w: 500, h: 500 }, { x: 0, y: 600, w: 1100, h: 500 }])).toBe("1x3");
  });
});

describe("slot helpers", () => {
  it("guesses 1 × N for a single column", () => {
    expect(guessLayout([0, 1, 2].map((i) => ({ x: 40, y: i * 400, w: 520, h: 350 })))).toBe("1x3");
  });

  it("keeps slots on the strip", () => {
    expect(clampSlot({ x: -20, y: 1700, w: 700, h: 10 })).toEqual({ x: 0, y: 1700, w: 600, h: 40 });
  });

  it("makes kebab-case ids", () => {
    expect(slugify("  Sakura Spring!  ")).toBe("sakura-spring");
    expect(slugify("Hari Raya · Édition 2027")).toBe("hari-raya-edition-2027");
  });
});
