import { describe, expect, it } from "vitest";
import { FRAME_CANVAS, frameCanvas, frameSchema, poseCount, WIDE_CANVAS } from "./schema";

// Copied verbatim from the Figma dev note: frames/retro-film/frame.json
const retroFilm = {
  id: "retro-film",
  name: "Retro Film",
  category: "classic",
  tag: "best-seller",
  tier: "premium",
  layout: "1x4",
  overlay: "overlay.png",
  slots: [
    { x: 48, y: 96, w: 504, h: 336 },
    { x: 48, y: 456, w: 504, h: 336 },
    { x: 48, y: 816, w: 504, h: 336 },
    { x: 48, y: 1176, w: 504, h: 336 },
  ],
  caption: { font: "Fraunces Italic", color: "#f4ebdd", y: 1580 },
  published: true,
};

describe("frameSchema", () => {
  it("accepts the frame.json example from the Figma dev note", () => {
    const frame = frameSchema.parse(retroFilm);
    expect(poseCount(frame)).toBe(4);
  });

  it("supports frames with six poses", () => {
    const sixSlots = Array.from({ length: 6 }, (_, i) => ({ x: 48, y: 60 + i * 280, w: 504, h: 260 }));
    const frame = frameSchema.parse({ ...retroFilm, layout: "1x6", slots: sixSlots });
    expect(poseCount(frame)).toBe(6);
  });

  it("rejects a slot outside the 600×1800 canvas", () => {
    const slots = [...retroFilm.slots.slice(0, 3), { x: 48, y: 1600, w: 504, h: 336 }];
    expect(frameSchema.safeParse({ ...retroFilm, slots }).success).toBe(false);
  });

  it("reads the page size from the slots: past 600 px = a wide 4×6 frame", () => {
    const wide = [{ x: 60, y: 300, w: 700, h: 600 }, { x: 780, y: 300, w: 360, h: 600 }];
    expect(frameCanvas(retroFilm.slots)).toBe(FRAME_CANVAS);
    expect(frameCanvas(wide)).toBe(WIDE_CANVAS);
    expect(frameSchema.safeParse({ ...retroFilm, layout: "2x1", slots: wide }).success).toBe(true);
    expect(frameSchema.safeParse({ ...retroFilm, layout: "2x1", slots: [wide[0], { ...wide[1], w: 460 }] }).success).toBe(false);
  });

  it("rejects a layout that does not match the slot count", () => {
    expect(frameSchema.safeParse({ ...retroFilm, layout: "2x2", slots: retroFilm.slots.slice(0, 3) }).success).toBe(false);
  });

  it("allows frames without a caption", () => {
    expect(frameSchema.safeParse({ ...retroFilm, caption: null }).success).toBe(true);
  });
});
