/** Light check (IMPLEMENTATION_PLAN.md T4): average luminance of a small video frame. */

export type LightLevel = "dark" | "dim" | "good" | "bright";

/** Mean relative luminance 0–1 of RGBA pixels. */
export function averageLuminance(data: Uint8ClampedArray): number {
  let sum = 0;
  const n = data.length / 4;
  if (!n) return 0;
  for (let i = 0; i < data.length; i += 4) sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  return sum / n / 255;
}

export function classifyLight(luma: number): LightLevel {
  if (luma < 0.12) return "dark";
  if (luma < 0.25) return "dim";
  if (luma > 0.82) return "bright";
  return "good";
}

/** Bars lit on the 5-bar light meter (Figma "LIGHT ▮▮▮▮▯"). */
export const lightBars = (luma: number) => Math.max(1, Math.min(5, Math.round(luma * 7)));

export const LIGHT_COPY: Record<LightLevel, { label: string; status: string; ok: boolean }> = {
  dark: { label: "Too dark", status: "TOO DARK", ok: false },
  dim: { label: "A bit dim", status: "A BIT DIM", ok: false },
  good: { label: "Good light", status: "GOOD", ok: true },
  bright: { label: "Too bright", status: "TOO BRIGHT", ok: false },
};
