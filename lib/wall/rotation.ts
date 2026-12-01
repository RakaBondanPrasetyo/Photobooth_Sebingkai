import type { WallItem } from "@/lib/api/types";

/**
 * Memory Wall rotation (IMPLEMENTATION_PLAN.md K7, K14, K22).
 *
 * The wall has a fixed number of slots. The Homepage booth "prints" the next
 * queued strip, which replaces the strip that has been on the wall longest.
 * The replaced strip goes to the back of the queue, so the wall keeps rotating
 * even with only static samples.
 *
 * Every item reaching this module must already be approved by its owner and an
 * admin: `GET /wall` only returns approved strips, and samples are our own.
 */

export interface WallSlot {
  item: WallItem;
  /** When this item was placed on the wall (ms). Lower = older. */
  placedAt: number;
}

export interface WallState {
  slots: WallSlot[];
  queue: WallItem[];
}

/** Approved strips first (newest first, as the API returns them), samples fill the gap. */
export function composeWall(approved: WallItem[], samples: WallItem[], count: number): WallItem[] {
  return [...approved, ...samples].slice(0, count);
}

/** The first `slotCount` items go on the wall, the rest wait in the queue. */
export function initWall(items: WallItem[], slotCount: number): WallState {
  return {
    slots: items.slice(0, slotCount).map((item) => ({ item, placedAt: Date.parse(item.approvedAt) })),
    queue: items.slice(slotCount),
  };
}

export function oldestSlotIndex(slots: WallSlot[]): number {
  return slots.reduce((oldest, slot, i) => (slot.placedAt < slots[oldest].placedAt ? i : oldest), 0);
}

export interface WallStep {
  printed: WallItem;
  slotIndex: number;
  state: WallState;
}

export function advanceWall(state: WallState, now: number): WallStep | null {
  const [printed, ...rest] = state.queue;
  if (!printed || state.slots.length === 0) return null;

  const slotIndex = oldestSlotIndex(state.slots);
  const replaced = state.slots[slotIndex].item;
  const slots = state.slots.map((slot, i) => (i === slotIndex ? { item: printed, placedAt: now } : slot));

  return { printed, slotIndex, state: { slots, queue: [...rest, replaced] } };
}
