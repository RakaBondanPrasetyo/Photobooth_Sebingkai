"use client";

import { frameColorOption, type FrameColor, type LayoutId } from "@/lib/booth/options";
import { applyMatrix, type FilterId, filterMatrix } from "@/lib/filters/matrix";
import { coverCrop, stripGeometry } from "./layout";

/** `var(--color-x)` → the computed color, so canvas paints the same token as CSS. */
export function resolveColor(value: string): string {
  const name = /var\((--[\w-]+)\)/.exec(value)?.[1];
  if (!name) return value;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#000";
}

function fontFamily(variable: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return v ? `${v}, ${fallback}` : fallback;
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/** Draw `src` into the rect, cover-cropped, with the filter applied to those pixels. */
function drawFiltered(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  rect: { x: number; y: number; w: number; h: number },
  filter: FilterId,
  intensity: number,
) {
  const x = Math.round(rect.x);
  const y = Math.round(rect.y);
  const w = Math.round(rect.w);
  const h = Math.round(rect.h);
  const crop = coverCrop(src.width, src.height, { w, h });
  ctx.drawImage(src, crop.x, crop.y, crop.w, crop.h, x, y, w, h);
  if (filter === "original" || intensity <= 0) return;
  const img = ctx.getImageData(x, y, w, h);
  applyMatrix(img.data, filterMatrix(filter, intensity));
  ctx.putImageData(img, x, y);
}

export interface StripInput {
  shots: HTMLCanvasElement[];
  layout: LayoutId;
  frameColor: FrameColor;
  filter: FilterId;
  filterIntensity: number;
  caption: string;
  date: string;
}

/** The final strip at print size (PRD: PNG 600×1800 for the classic strip). */
export async function composeStrip(input: StripInput): Promise<HTMLCanvasElement> {
  const g = stripGeometry(input.layout);
  const frame = frameColorOption(input.frameColor);
  const out = canvas(g.width, g.height);
  const ctx = out.getContext("2d", { willReadFrequently: true })!;

  ctx.fillStyle = resolveColor(frame.fill);
  ctx.fillRect(0, 0, g.width, g.height);
  g.slots.forEach((slot, i) => {
    const shot = input.shots[i];
    if (shot) drawFiltered(ctx, shot, slot, input.filter, input.filterIntensity);
  });

  const serif = fontFamily("--font-fraunces", "Georgia, serif");
  const mono = fontFamily("--font-space-mono", "ui-monospace, monospace");
  await Promise.all([
    document.fonts.load(`italic ${g.caption.size}px ${serif}`),
    document.fonts.load(`${g.date.size}px ${mono}`),
  ]).catch(() => undefined);

  ctx.fillStyle = resolveColor(frame.text);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  if (input.caption.trim()) {
    ctx.font = `italic ${g.caption.size}px ${serif}`;
    ctx.fillText(input.caption.trim(), g.width / 2, g.caption.y, g.width - 60);
  }
  ctx.font = `${g.date.size}px ${mono}`;
  ctx.globalAlpha = 0.85;
  ctx.fillText(input.date, g.width / 2, g.date.y);
  ctx.globalAlpha = 1;
  return out;
}

export const toBlob = (c: HTMLCanvasElement, type = "image/png", quality?: number) =>
  new Promise<Blob>((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error("Canvas export failed"))), type, quality),
  );

/** Looping GIF of the poses, each framed in the strip color (Keep: "all 4 poses, looping"). */
export async function composeGif(input: StripInput): Promise<Blob> {
  const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
  const W = 480;
  const H = 360;
  const border = 18;
  const frameFill = resolveColor(frameColorOption(input.frameColor).fill);
  const c = canvas(W, H);
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  const gif = GIFEncoder();
  for (const shot of input.shots) {
    ctx.fillStyle = frameFill;
    ctx.fillRect(0, 0, W, H);
    drawFiltered(ctx, shot, { x: border, y: border, w: W - border * 2, h: H - border * 2 }, input.filter, input.filterIntensity);
    const { data } = ctx.getImageData(0, 0, W, H);
    const palette = quantize(data, 256);
    gif.writeFrame(applyPalette(data, palette), W, H, { palette, delay: 700 });
  }
  gif.finish();
  return new Blob([gif.bytes()], { type: "image/gif" });
}

/** Print-ready PDF at the strip's real size (300 dpi). */
export async function composePdf(strip: HTMLCanvasElement, inches: { w: number; h: number }): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "in", format: [inches.w, inches.h] });
  doc.addImage(strip, "PNG", 0, 0, inches.w, inches.h);
  return doc.output("blob");
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
