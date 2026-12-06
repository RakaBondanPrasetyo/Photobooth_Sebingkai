"use client";

import { useEffect, useMemo, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Frame } from "@/lib/api/types";
import { layoutOption } from "@/lib/booth/options";
import type { BoothSettings } from "@/lib/booth/session";
import { freeDesign, premiumDesign, type StripDesign } from "@/lib/frames/design";

/** Published Premium frames (`GET /frames?tier=premium`), fetched once per page load. */
let cache: Frame[] | null = null;
let inflight: Promise<Frame[]> | null = null;

function loadFrames(): Promise<Frame[]> {
  if (cache) return Promise.resolve(cache);
  inflight ??= api
    .getFrames({ tier: "premium" })
    .then(({ frames }) => (cache = frames))
    .finally(() => (inflight = null));
  return inflight;
}

export function useFrames(enabled = true) {
  const [frames, setFrames] = useState<Frame[] | null>(cache);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    loadFrames().then(
      (f) => live && setFrames(f),
      (e) => live && setError(errorMessage(e)),
    );
    return () => {
      live = false;
    };
  }, [attempt, enabled]);

  return {
    frames,
    error,
    retry: () => {
      setError(null);
      setAttempt((a) => a + 1);
    },
  };
}

export interface BoothLook {
  premium: boolean;
  /** Null while Premium frames load (or the saved frame no longer exists). */
  design: StripDesign | null;
  frame: Frame | null;
  poses: number;
  /** "Curtain Red" / "Retro Film" */
  lookLabel: string;
  /** "1 × 4" */
  grid: string;
}

/** What the strip looks like for these settings: Free color + layout, or the Premium frame. */
export function useBoothLook(
  settings: BoothSettings,
): BoothLook & { allFrames: Frame[] | null; framesError: string | null; retryFrames: () => void } {
  const premium = settings.booth === "premium";
  const { frames, error, retry } = useFrames(premium);
  const frame = premium ? (frames?.find((f) => f.id === settings.frameId) ?? null) : null;
  // Stable across renders: Keep composes (and uploads) the strip whenever the design changes.
  const design = useMemo(
    () => (premium ? (frame ? premiumDesign(frame) : null) : freeDesign(settings.layout, settings.frameColor)),
    [premium, frame, settings.layout, settings.frameColor],
  );
  if (!premium) {
    const layout = layoutOption(settings.layout);
    return {
      premium,
      design,
      frame: null,
      poses: layout.poses,
      lookLabel: design!.label.replace(/^(Strip|Grid) in /, ""),
      grid: layout.grid,
      allFrames: null,
      framesError: null,
      retryFrames: retry,
    };
  }
  const [cols, rows] = (frame?.layout ?? "1x4").split("x");
  return {
    premium,
    design,
    frame,
    poses: frame?.slots.length ?? 4,
    lookLabel: frame?.name ?? "Premium frame",
    grid: `${cols} × ${rows}`,
    allFrames: frames,
    framesError: error,
    retryFrames: retry,
  };
}
