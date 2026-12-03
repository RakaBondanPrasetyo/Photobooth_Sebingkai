"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { frameColorOption, type FrameColor, type LayoutId } from "@/lib/booth/options";
import { type FilterId, filterMatrix, toSvgValues } from "@/lib/filters/matrix";
import { stripGeometry } from "@/lib/compose/layout";
import { BoltIcon, POSE_ICONS } from "./icons";

/**
 * SVG color-matrix filter for live camera and preview photos. Returns the CSS `filter` value.
 * color-interpolation-filters=sRGB keeps the math identical to lib/compose (canvas works in sRGB).
 */
export function useFilterCss(filter: FilterId, intensity: number): { css: string; defs: React.ReactNode } {
  const id = `f${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (filter === "original" || intensity <= 0) return { css: "none", defs: null };
  return {
    css: `url(#${id})`,
    defs: (
      <svg aria-hidden width="0" height="0" className="absolute">
        <filter id={id} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values={toSvgValues(filterMatrix(filter, intensity))} />
        </filter>
      </svg>
    ),
  };
}

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/** Warm stand-in photo used before the real shots exist (Figma "Shot 1–4"). */
export const PLACEHOLDER_PHOTO =
  "linear-gradient(160deg, color-mix(in srgb, var(--color-step-mustard) 55%, var(--color-cream)) 0%, color-mix(in srgb, var(--color-step-terracotta) 70%, var(--color-ink)) 100%)";

/**
 * The strip in the DOM, laid out with the same geometry as the printed PNG (lib/compose/layout).
 * - preview: placeholder photos with icons (Customize).
 * - rail: real shots, the pose being shot marked "NOW", empty slots numbered (Capture).
 */
export function StripPreview({
  layout,
  frameColor,
  caption,
  date,
  filterCss,
  shots,
  activeIndex = -1,
  variant = "preview",
  className = "",
}: {
  layout: LayoutId;
  frameColor: FrameColor;
  caption: string;
  date: string;
  filterCss: string;
  shots?: (string | null)[];
  activeIndex?: number;
  variant?: "preview" | "rail";
  className?: string;
}) {
  const g = stripGeometry(layout);
  const frame = frameColorOption(frameColor);
  const cq = (px: number) => `${(px / g.width) * 100}cqw`;

  return (
    <div
      className={`relative rounded-xs shadow-[0_10px_24px_rgb(0_0_0/0.4)] [container-type:inline-size] ${className}`}
      style={{
        aspectRatio: `${g.width} / ${g.height}`,
        background: frame.fill,
        boxShadow: frame.edge ? `inset 0 0 0 1px ${frame.edge}, 0 10px 24px rgb(0 0 0 / 0.4)` : undefined,
      }}
      role="img"
      aria-label={`${layout === "2x2" ? "Grid" : "Strip"} preview in ${frame.label}${caption ? `, caption “${caption}”` : ""}`}
    >
      {g.slots.map((s, i) => {
        const shot = shots?.[i];
        const Icon = POSE_ICONS[i % POSE_ICONS.length];
        const style = { left: pct(s.x, g.width), top: pct(s.y, g.height), width: pct(s.w, g.width), height: pct(s.h, g.height) };
        if (shot) {
          return (
            <motion.img
              // Slot + photo: a new photo in the slot replays the drop, and two identical frames can't clash.
              key={`${i}:${shot}`}
              src={shot}
              alt=""
              initial={{ opacity: 0, y: "-30%", scale: 1.08 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 380, damping: 26 }}
              className="absolute object-cover"
              style={{ ...style, filter: filterCss }}
            />
          );
        }
        if (variant === "rail") {
          const active = i === activeIndex;
          return (
            <div
              key={i}
              className={`absolute grid place-items-center ${active ? "border-[1.5px] border-dashed border-step-mustard bg-ink text-step-terracotta" : ""}`}
              style={{ ...style, background: active ? undefined : `color-mix(in srgb, ${frame.fill} 72%, var(--color-ink))` }}
            >
              {active ? (
                <span className="flex flex-col items-center gap-1 font-mono text-[9px] font-bold tracking-[0.16em] text-cream">
                  <BoltIcon className="size-4 text-step-terracotta" />
                  NOW
                </span>
              ) : (
                <span className="font-display text-[22px] italic" style={{ color: frame.text, opacity: 0.55 }}>
                  {i + 1}
                </span>
              )}
            </div>
          );
        }
        return (
          <div key={i} className="absolute grid place-items-center" style={{ ...style, background: PLACEHOLDER_PHOTO, filter: filterCss }}>
            <Icon className="w-[22%] max-w-8 text-cream/85" />
          </div>
        );
      })}
      {caption && (
        <p
          className="absolute inset-x-[4%] truncate text-center font-display leading-none italic"
          style={{ top: pct(g.caption.y, g.height), translate: "0 -82%", fontSize: cq(g.caption.size), color: frame.text }}
        >
          {caption}
        </p>
      )}
      <p
        className="absolute inset-x-0 text-center font-mono leading-none"
        style={{ top: pct(g.date.y, g.height), translate: "0 -82%", fontSize: cq(g.date.size), color: frame.text, opacity: 0.85 }}
      >
        {date}
      </p>
    </div>
  );
}
