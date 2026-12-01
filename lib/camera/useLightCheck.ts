"use client";

import { type RefObject, useEffect, useState } from "react";
import { averageLuminance } from "./light";

/** Samples a tiny copy of the video twice a second and returns its mean luminance (0–1), or null before the first sample. */
export function useLightCheck(videoRef: RefObject<HTMLVideoElement | null>, active: boolean): number | null {
  const [luma, setLuma] = useState<number | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 18;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const id = window.setInterval(() => {
      const video = videoRef.current;
      if (!ctx || !video || video.readyState < 2) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      setLuma(averageLuminance(ctx.getImageData(0, 0, canvas.width, canvas.height).data));
    }, 500);
    return () => window.clearInterval(id);
  }, [videoRef, active]);

  return active ? luma : null;
}
