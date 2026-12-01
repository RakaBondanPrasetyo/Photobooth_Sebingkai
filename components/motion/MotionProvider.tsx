"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/** Motion respects prefers-reduced-motion: transforms are skipped, opacity fades stay. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
