import type { LayoutId } from "@/lib/booth/options";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StripGeometry {
  width: number;
  height: number;
  /** Print size in inches at 300 dpi. */
  inches: { w: number; h: number };
  slots: Rect[];
  /** Baselines (center x) for caption and date. */
  caption: { y: number; size: number };
  date: { y: number; size: number };
}

/**
 * Strip geometry in output pixels (PRD: 600×1800 = 2×6 in at 300 dpi).
 * Grid 2×2 is printed as a 4×6 in card (1200×1800): a 2×2 grid inside a 2-inch strip
 * would leave tall, narrow cells that cut faces off (§4.7).
 * The live preview and the final canvas both read this, so they match.
 */
export function stripGeometry(layout: LayoutId): StripGeometry {
  if (layout === "2x2") {
    const width = 1200;
    const height = 1800;
    const pad = 48;
    const gap = 24;
    const footer = 250;
    const w = (width - pad * 2 - gap) / 2;
    const h = (height - pad - footer - gap) / 2;
    const slots: Rect[] = [0, 1, 2, 3].map((i) => ({
      x: pad + (i % 2) * (w + gap),
      y: pad + Math.floor(i / 2) * (h + gap),
      w,
      h,
    }));
    return {
      width,
      height,
      inches: { w: 4, h: 6 },
      slots,
      caption: { y: height - footer + 120, size: 64 },
      date: { y: height - footer + 190, size: 30 },
    };
  }

  const count = layout === "1x3" ? 3 : 4;
  const width = 600;
  const height = 1800;
  const pad = 36;
  const gap = 22;
  const footer = 220;
  const w = width - pad * 2;
  const h = (height - pad - footer - gap * (count - 1)) / count;
  const slots: Rect[] = Array.from({ length: count }, (_, i) => ({ x: pad, y: pad + i * (h + gap), w, h }));
  return {
    width,
    height,
    inches: { w: 2, h: 6 },
    slots,
    caption: { y: height - footer + 105, size: 46 },
    date: { y: height - footer + 160, size: 24 },
  };
}

/** Source crop that fills `target` without stretching (CSS object-fit: cover). */
export function coverCrop(srcW: number, srcH: number, target: { w: number; h: number }): Rect {
  const scale = Math.max(target.w / srcW, target.h / srcH);
  const w = target.w / scale;
  const h = target.h / scale;
  return { x: (srcW - w) / 2, y: (srcH - h) / 2, w, h };
}
