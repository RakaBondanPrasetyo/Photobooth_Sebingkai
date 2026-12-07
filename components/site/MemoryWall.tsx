"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useImperativeHandle, useRef, type Ref } from "react";
import { DesignScale } from "@/components/motion/DesignScale";
import type { WallSlot } from "@/lib/wall/rotation";
import { Polaroid } from "./Polaroid";
import { WALL_DESIGN, WALL_SLOT_LAYOUT, WALL_TAPES } from "./wallLayout";

export interface MemoryWallHandle {
  /** Viewport rect of a polaroid slot, used as the landing spot of a printed strip. */
  slotRect(index: number): DOMRect | null;
}

interface Props {
  slots: WallSlot[];
  /** Slot that is about to be replaced by a flying strip: its current polaroid fades out. */
  incomingSlot: number | null;
  ref?: Ref<MemoryWallHandle>;
}

/** Memory Wall (Figma 3:107). Strips tilt ±3° and drift slightly on scroll (desktop only). */
export function MemoryWall({ slots, incomingSlot, ref }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: rootRef, offset: ["start end", "end start"] });

  useImperativeHandle(ref, () => ({
    slotRect: (i) => slotRefs.current[i]?.getBoundingClientRect() ?? null,
  }));

  const newest = slots.reduce<WallSlot | null>((a, s) => (!a || s.placedAt > a.placedAt ? s : a), null);
  const featured = newest ? (newest.item.handle ?? newest.item.caption) : "@username";

  return (
    <section aria-labelledby="wall-title" ref={rootRef} className="w-full">
      <DesignScale w={WALL_DESIGN.w} h={WALL_DESIGN.h} canvasClassName="rounded border-[1.5px] border-(--color-dashed) bg-cream">
        <h2 id="wall-title" className="absolute top-5 left-6 font-mono text-xs font-bold tracking-[0.14em] text-curtain-red">
          THE MEMORY WALL
        </h2>
        <p className="absolute top-10 left-6 font-hand text-xl text-ink">
          featured: <span className="font-bold">{featured}</span>
        </p>

        <ul aria-label="Strips shared by the community">
          {WALL_SLOT_LAYOUT.map((pos, i) => {
            const slot = slots[i];
            return (
              <li
                key={i}
                // Hovered polaroid comes to the front (owner request, 7 Dec 2026).
                className="absolute hover:!z-20"
                style={{ left: pos.x, top: pos.y, width: pos.w, height: pos.h, zIndex: i === incomingSlot ? 5 : 1 }}
              >
                <Drift progress={scrollYProgress} depth={reduce ? 0 : pos.depth}>
                  <div ref={(el) => void (slotRefs.current[i] = el)} style={{ width: pos.w, height: pos.h }}>
                    <AnimatePresence initial={false}>
                      {slot && i !== incomingSlot && (
                        <motion.div
                          key={slot.item.id}
                          className="group absolute inset-0"
                          initial={{ opacity: reduce ? 0 : 1, rotate: pos.rotate }}
                          animate={{ opacity: 1, rotate: pos.rotate }}
                          exit={{ opacity: 0 }}
                          // Hover: the polaroid straightens, lifts and grows a little, like picking it off the wall.
                          whileHover={reduce ? undefined : { rotate: 0, scale: 1.08, y: -8 }}
                          transition={{ default: { type: "spring", stiffness: 320, damping: 22 }, opacity: { duration: 0.3 } }}
                        >
                          <Polaroid item={slot.item} w={pos.w} h={pos.h} captionSize={pos.caption} />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </Drift>
              </li>
            );
          })}
        </ul>

        {WALL_TAPES.map((tape) => (
          <span
            key={tape.slot}
            aria-hidden
            className="absolute z-10 h-4 w-11 bg-step-mustard/70"
            style={{ left: tape.x, top: tape.y }}
          />
        ))}

        <Link
          href="/community"
          className="absolute top-[730px] left-6 flex h-[46px] w-[364px] items-center justify-center rounded-md border-2 border-ink bg-cream text-sm font-semibold tracking-[0.04em] transition-colors duration-200 hover:bg-paper"
        >
          See the whole wall&nbsp;&nbsp;→
        </Link>
        <p className="absolute top-[788px] left-6 w-[364px] text-center font-mono text-[10px] text-muted">
          Only photos shared with the owner’s consent appear here.
        </p>
      </DesignScale>
    </section>
  );
}

/** Slight scroll parallax, desktop only (md+). Depth 0 = static. */
function Drift({ progress, depth, children }: { progress: MotionValue<number>; depth: number; children: React.ReactNode }) {
  const y = useTransform(progress, [0, 1], [depth, -depth]);
  return (
    <motion.div className="max-md:!transform-none" style={depth ? { y } : undefined}>
      {children}
    </motion.div>
  );
}
