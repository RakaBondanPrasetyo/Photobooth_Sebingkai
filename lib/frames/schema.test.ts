import { describe, expect, it } from "vitest";
import { frameSchema, poseCount } from "./schema";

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

  it("rejects a layout that does not match the slot count", () => {
    expect(frameSchema.safeParse({ ...retroFilm, layout: "2x2", slots: retroFilm.slots.slice(0, 3) }).success).toBe(false);
  });

  it("allows frames without a caption", () => {
    expect(frameSchema.safeParse({ ...retroFilm, caption: null }).success).toBe(true);
  });
});
