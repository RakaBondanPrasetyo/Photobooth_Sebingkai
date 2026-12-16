/**
 * Polaroid positions on the Homepage Memory Wall, in design px (Figma 3:107, 412 × 840).
 * Rotations are a fixed ±3° scatter (Figma does not expose them); fixed so server
 * and client render the same thing.
 */
export const WALL_DESIGN = { w: 412, h: 840 } as const;

/**
 * Band a polaroid or strip may cover: below "featured:" and above the
 * "See the whole wall" button (top 730), with room for the scroll drift (±18).
 */
export const WALL_CONTENT = { top: 66, bottom: 708 } as const;

export const WALL_SLOT_LAYOUT = [
  { x: 18, y: 84, w: 128, h: 156, caption: 18, rotate: -3, depth: 10 },
  { x: 152, y: 62, w: 112, h: 137, caption: 16, rotate: 2, depth: 16 },
  { x: 272, y: 92, w: 120, h: 146, caption: 17, rotate: -1.5, depth: 8 },
  { x: 26, y: 258, w: 112, h: 137, caption: 16, rotate: 3, depth: 14 },
  { x: 148, y: 206, w: 136, h: 166, caption: 19, rotate: -2, depth: 6 },
  { x: 296, y: 262, w: 104, h: 127, caption: 15, rotate: 1.5, depth: 18 },
  { x: 16, y: 420, w: 124, h: 151, caption: 17, rotate: 2.5, depth: 9 },
  { x: 142, y: 404, w: 100, h: 122, caption: 14, rotate: -2.5, depth: 15 },
  { x: 244, y: 392, w: 132, h: 161, caption: 18, rotate: 1, depth: 7 },
  { x: 60, y: 566, w: 116, h: 142, caption: 16, rotate: -1, depth: 13 },
  { x: 200, y: 548, w: 128, h: 156, caption: 18, rotate: 2, depth: 11 },
] as const;

/** Washi tape strips (mustard @ 70%), on polaroids 1, 4, 7 and 10. */
export const WALL_TAPES = [
  { x: 60, y: 78, slot: 0 },
  { x: 60, y: 252, slot: 3 },
  { x: 56, y: 414, slot: 6 },
  { x: 96, y: 560, slot: 9 },
] as const;
