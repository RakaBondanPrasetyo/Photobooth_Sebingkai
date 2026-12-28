"use client";

import { useState } from "react";
import type { WallItem } from "@/lib/api/types";
import { isSampleItem, wallLabel } from "@/lib/wall/source";
import { WallImage } from "./WallImage";
import { WALL_CONTENT } from "./wallLayout";

/** A real strip stands taller than the polaroid slot, so its four poses stay readable. */
const STRIP_HEIGHT = 1.3;
/** A 2×6 strip, until the image says otherwise (2×2 grids and newspaper frames are 4×6). */
const STRIP_RATIO = 1 / 3;

const cardClass =
  "bg-cream shadow-[0_6px_14px_rgb(43_33_28/0.22)] transition-shadow duration-300 group-hover:shadow-[0_18px_32px_rgb(43_33_28/0.32)]";

/**
 * Polaroid from the Memory Wall (Figma 3:110…): cream card, 7 px border,
 * photo about 69% of the height, Caveat caption underneath. Sizes in design px.
 * A real strip keeps its own shape (owner, 16 Dec 2026): a tall strip card,
 * centred on the slot and a little taller than it, so it may overlap its
 * neighbours like a strip pinned on a board. Its size follows the slot (small,
 * medium, large). `y` is the slot's top on the wall: the card is kept inside
 * `WALL_CONTENT`, so it never covers "See the whole wall". Tapping it shows it up close.
 */
export function Polaroid({
  item,
  w,
  h,
  y,
  captionSize,
}: {
  item: WallItem;
  w: number;
  h: number;
  y?: number;
  captionSize: number;
}) {
  if (!isSampleItem(item)) return <StripCard item={item} w={w} h={h} y={y} captionSize={captionSize} />;

  const photoH = Math.round(h * 0.69);
  return (
    <figure className={`relative ${cardClass}`} style={{ width: w, height: h, padding: 7 }}>
      <div className="relative w-full overflow-hidden bg-paper-deep" style={{ height: photoH }}>
        <WallImage item={item} sizes={`${w}px`} />
      </div>
      <figcaption
        className="truncate pt-1 text-center font-hand font-bold leading-tight text-ink"
        style={{ fontSize: captionSize }}
      >
        {wallLabel(item)}
      </figcaption>
    </figure>
  );
}

function StripCard({
  item,
  w,
  h,
  y,
  captionSize,
}: {
  item: WallItem;
  w: number;
  h: number;
  y?: number;
  captionSize: number;
}) {
  const [ratio, setRatio] = useState(STRIP_RATIO);
  const pad = 5;
  const stripH = Math.round(h * STRIP_HEIGHT);
  const stripW = Math.round(stripH * ratio);
  const labelSize = Math.round(captionSize * 0.85);
  const cardW = stripW + pad * 2;
  const cardH = stripH + pad + Math.round(labelSize * 1.25) + 6;

  // Centred on the slot, then nudged back inside the wall's content band.
  let top = (h - cardH) / 2;
  if (y !== undefined) {
    top = Math.min(top, WALL_CONTENT.bottom - y - cardH);
    top = Math.max(top, WALL_CONTENT.top - y);
  }

  return (
    // The slot keeps its size (layout, hover, flight); the card overflows it.
    <div className="relative" style={{ width: w, height: h }}>
      <figure
        className={`absolute ${cardClass}`}
        style={{ left: (w - cardW) / 2, top, width: cardW, height: cardH, padding: pad, paddingBottom: 0 }}
      >
        <div className="relative overflow-hidden bg-paper-deep" style={{ width: stripW, height: stripH }}>
          <WallImage
            item={item}
            sizes={`${stripW}px`}
            onLoad={({ currentTarget: img }) => img.naturalHeight && setRatio(img.naturalWidth / img.naturalHeight)}
          />
        </div>
        <figcaption
          className="truncate pt-0.5 text-center font-hand font-bold leading-tight text-ink"
          style={{ fontSize: labelSize }}
        >
          {wallLabel(item)}
        </figcaption>
      </figure>
    </div>
  );
}
