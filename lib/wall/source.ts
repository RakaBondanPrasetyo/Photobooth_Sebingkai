import type { WallItem } from "@/lib/api/types";
import { composeWall } from "./rotation";

/** Polaroid slots on the Homepage Memory Wall (Figma 3:107 has 11). */
export const WALL_SLOTS = 11;
/** Same page size as `GET /wall?limit=12`: 11 on the wall + 1 waiting in the booth. */
export const WALL_LIMIT = 12;

/**
 * Static samples from the Figma Homepage (captions of Polaroid 1–11 and the
 * booth screen strip "@community"). Newest first, like the API.
 */
const captions = [
  "@mira",
  "dio + ayu",
  "ldr night",
  "besties",
  "@kenzo",
  "first strip",
  "with mom",
  "@lina",
  "dua kota",
  "bff run",
  "prom",
  "@community",
];

export const SAMPLE_WALL: WallItem[] = captions.map((caption, i) => ({
  id: `sample-${String(i + 1).padStart(2, "0")}`,
  imageUrl: `/wall/sample-${String(i + 1).padStart(2, "0")}.svg`,
  caption,
  handle: caption.startsWith("@") ? caption : undefined,
  // One day apart, newest first.
  approvedAt: new Date(Date.UTC(2026, 10, 26 - i, 10)).toISOString(),
}));

/**
 * Phase 1: static data only. Phase 5 swaps the empty list below for
 * `GET /wall?limit=12` through lib/api; the rest of the UI stays the same.
 */
export async function getWallItems(): Promise<WallItem[]> {
  const approved: WallItem[] = [];
  return composeWall(approved, SAMPLE_WALL, WALL_LIMIT);
}
