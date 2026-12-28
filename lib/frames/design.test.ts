import { describe, expect, it } from "vitest";
import { MOCK_FRAMES } from "@/lib/api/mock/frames";
import { frameSchema } from "./schema";
import { dateText, fitCaptionSize, freeDesign, isWide, premiumDesign, sprocketYs } from "./design";

const retro = MOCK_FRAMES.find((f) => f.id === "retro-film")!;

describe("mock Premium frames", () => {
  it("are the six Premium frames, each valid against frame.json rules", () => {
    expect(MOCK_FRAMES.map((f) => f.id)).toEqual([
      "retro-film",
      "ketupat-lebaran",
      "prom-night",
      "confetti-birthday",
      "love-letter",
      "polaroid-classic",
    ]);
    for (const f of MOCK_FRAMES) {
      const parsed = frameSchema.safeParse({ ...f, overlay: "overlay.png", published: true, caption: f.caption && { ...f.caption } });
      expect(parsed.success, `${f.id}: ${parsed.error?.message}`).toBe(true);
    }
  });

  it("Retro Film uses the slots from the dev note", () => {
    expect(retro.slots[0]).toEqual({ x: 48, y: 96, w: 504, h: 336 });
    expect(retro.caption).toEqual({ font: "Fraunces Italic", color: "#f4ebdd", y: 1580 });
  });
});

describe("strip designs", () => {
  it("Free keeps the phase 2 geometry", () => {
    const d = freeDesign("2x2", "sage");
    expect([d.width, d.height, d.slots.length]).toEqual([1200, 1800, 4]);
    expect(d.date.style).toBe("stamp");
  });

  it("Retro Film is a film strip with sprockets, title and edge code", () => {
    const d = premiumDesign(retro);
    expect(d.title?.text).toBe("★  RETRO FILM  ★");
    expect(d.sprockets).toBeDefined();
    expect(sprocketYs(d.sprockets!).every((y) => y >= 96 && y + 24 <= 1512)).toBe(true);
    expect(dateText(d, "02 · 12 · 2026")).toBe("ROLL 07  ·  02.12.26  ·  ▸ 1A");
  });

  it("plain Premium frames show their motif and keep everything on the strip", () => {
    for (const f of MOCK_FRAMES.filter((x) => x.id !== "retro-film")) {
      const d = premiumDesign(f);
      expect(d.motif).toBeDefined();
      expect(d.date.y + d.date.size).toBeLessThanOrEqual(d.height);
      expect(d.motif!.y).toBeGreaterThan(d.slots[3].y + d.slots[3].h);
    }
  });

  it("an unknown frame from the backend still gets a usable design", () => {
    const d = premiumDesign({ ...retro, id: "new-admin-frame" });
    expect(d.slots).toHaveLength(4);
    expect(d.motif).toBeUndefined();
  });
});

describe("fitCaptionSize", () => {
  const d = freeDesign("1x4", "ink");
  // A stand-in font: every character is half an em wide.
  const measure = (text: string) => (px: number) => text.length * px * 0.5;

  it("keeps the design size when the caption fits", () => {
    expect(fitCaptionSize(d, measure("dua kota"))).toBe(d.caption.size);
  });
  it("shrinks a long caption so it stays inside the strip", () => {
    const text = "x".repeat(30);
    const size = fitCaptionSize(d, measure(text));
    expect(size).toBeLessThan(d.caption.size);
    expect(measure(text)(size)).toBeLessThanOrEqual(d.width - 60);
  });
});

describe("overlayDesign", () => {
  const frame = {
    id: "sakura",
    name: "Sakura",
    category: "seasonal" as const,
    tier: "premium" as const,
    layout: "1x4",
    slots: [0, 1, 2, 3].map((i) => ({ x: 40, y: 40 + i * 380, w: 520, h: 350 })),
    caption: { font: "Fraunces Italic", color: "#b5372d", y: 1660 },
    thumbnailUrl: "blob:sakura",
  };

  it("frames with art are drawn from the art, with the frame's caption spot", () => {
    const d = premiumDesign(frame);
    expect(d.overlay).toBe("blob:sakura");
    expect(d.slots).toBe(frame.slots);
    expect(d.caption).toMatchObject({ y: 1660, color: "#b5372d" });
    expect(d.date.y).toBe(1715);
    expect(d.textless).toBeUndefined();
  });

  it("a wide frame prints 4×6 in; the others stay 2×6", () => {
    const wide = premiumDesign({ ...frame, layout: "2x1", slots: [{ x: 60, y: 300, w: 530, h: 900 }, { x: 610, y: 300, w: 530, h: 900 }] });
    expect([wide.width, wide.height, wide.inches, isWide(wide)]).toEqual([1200, 1800, { w: 4, h: 6 }, true]);
    const strip = premiumDesign(frame);
    expect([strip.width, strip.height, strip.inches, isWide(strip)]).toEqual([600, 1800, { w: 2, h: 6 }, false]);
  });

  it("no caption in frame.json = no caption and no date", () => {
    expect(premiumDesign({ ...frame, caption: null }).textless).toBe(true);
  });

  it("frames without art keep their drawn catalog look", () => {
    expect(premiumDesign({ ...frame, id: "retro-film", thumbnailUrl: "" }).overlay).toBeUndefined();
  });
});
