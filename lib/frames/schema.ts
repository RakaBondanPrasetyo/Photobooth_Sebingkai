import { z } from "zod";

/**
 * Frame definition, following the "frame.json" format from the Figma dev note
 * (Customize Premium · Dev Note / Frame Collection, node 27:1423).
 *
 * Coordinates are in the base canvas: a 2×6 in strip at 300 dpi = 600 × 1800 px.
 * Premium output is rendered at 2× (1200 × 3600), see IMPLEMENTATION_PLAN.md K6.
 */
export const FRAME_CANVAS = { width: 600, height: 1800 } as const;

/** Wide frames (the newspapers, owner 28 Dec 2026): a 4×6 in print, 1200 × 1800 px (2×: 2400 × 3600). */
export const WIDE_CANVAS = { width: 1200, height: 1800 } as const;

export type FrameCanvas = typeof FRAME_CANVAS | typeof WIDE_CANVAS;

/**
 * The canvas a frame is drawn on. Read from its slots, so frame.json and the API
 * need no extra field: a slot past the strip's 600 px means the frame is wide.
 */
export const frameCanvas = (slots: { x: number; w: number }[]): FrameCanvas =>
  slots.some((s) => s.x + s.w > FRAME_CANVAS.width) ? WIDE_CANVAS : FRAME_CANVAS;

const slotSchema = z.object({
  x: z.number().int().nonnegative(),
  y: z.number().int().nonnegative(),
  w: z.number().int().positive(),
  h: z.number().int().positive(),
});

export const frameSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "id must be kebab-case"),
    name: z.string().min(1),
    category: z.enum(["classic", "seasonal", "celebration"]),
    tag: z.enum(["best-seller", "new"]).optional(),
    tier: z.enum(["free", "premium"]),
    layout: z.string().regex(/^\d+x\d+$/, 'layout must look like "1x4"'),
    overlay: z.string().min(1),
    // Number of poses = number of slots (IMPLEMENTATION_PLAN.md K11).
    slots: z.array(slotSchema).min(1),
    caption: z
      .object({
        font: z.string().min(1),
        color: z.string().regex(/^#[0-9a-f]{6}$/i),
        y: z.number().int().nonnegative(),
      })
      .nullable(),
    published: z.boolean(),
  })
  .superRefine((frame, ctx) => {
    const canvas = frameCanvas(frame.slots);
    frame.slots.forEach((slot, i) => {
      if (slot.x + slot.w > canvas.width || slot.y + slot.h > canvas.height) {
        ctx.addIssue({
          code: "custom",
          path: ["slots", i],
          message: `slot ${i + 1} falls outside the ${canvas.width}×${canvas.height} canvas`,
        });
      }
    });

    const [cols, rows] = frame.layout.split("x").map(Number);
    if (cols * rows !== frame.slots.length) {
      ctx.addIssue({
        code: "custom",
        path: ["slots"],
        message: `layout ${frame.layout} expects ${cols * rows} slots, got ${frame.slots.length}`,
      });
    }
  });

export type Frame = z.infer<typeof frameSchema>;

/** Number of poses a session needs for this frame. */
export const poseCount = (frame: Frame) => frame.slots.length;
