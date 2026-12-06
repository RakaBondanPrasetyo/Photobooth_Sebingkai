import { FRAMES } from "@/lib/frames/catalog";
import type { Frame } from "../types";

/**
 * Published Premium frames as the backend would return them (`GET /frames`).
 * Retro Film follows `frames/retro-film/frame.json` from the Figma dev note
 * (27:1423); the other five are plain strips with the same 1×4 layout.
 */

type Slot = Frame["slots"][number];

/** frame.json for Retro Film (Figma 27:1435). */
const RETRO_SLOTS: Slot[] = [96, 456, 816, 1176].map((y) => ({ x: 48, y, w: 504, h: 336 }));

/** Plain 1×4 strip: slots on top, motif + caption + date underneath. */
const PLAIN_SLOTS: Slot[] = [0, 1, 2, 3].map((i) => ({ x: 36, y: 36 + i * 382, w: 528, h: 360 }));

const TEXT_ON: Record<string, string> = { cream: "#2b211c" };

export const MOCK_FRAMES: Frame[] = FRAMES.filter((f) => f.group === "premium").map((f) => {
  const film = f.style === "film";
  return {
    id: f.slug,
    name: f.name,
    category: f.category as Frame["category"],
    tag: f.badge === "BEST SELLER" ? "best-seller" : f.badge === "NEW" ? "new" : undefined,
    tier: "premium",
    layout: "1x4",
    slots: film ? RETRO_SLOTS : PLAIN_SLOTS,
    caption: film
      ? { font: "Fraunces Italic", color: "#f4ebdd", y: 1580 }
      : { font: "Fraunces Italic", color: TEXT_ON[f.color] ?? "#fff9ee", y: 1705 },
    // No overlay art exists yet: the UI draws these frames from their id (lib/frames/design).
    thumbnailUrl: "",
    description: f.description,
  };
});
