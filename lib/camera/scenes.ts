/**
 * Background scenes for the booth (owner decision 28 Dec 2026): six illustrations drawn
 * in code in the site's palette, so there are no image files and no licensing to track.
 * Each draws to any size; the booth caches one canvas per scene and size.
 */

export const SCENE_IDS = ["curtain", "retro", "sunset", "bokeh", "paper", "film"] as const;
export type SceneId = (typeof SCENE_IDS)[number];

const INK = "#2b211c";
const CREAM = "#fff9ee";
const PAPER = "#f4ebdd";
const PAPER_DEEP = "#eadfcb";
const RED = "#b5372d";
const RED_DEEP = "#7e1f1a";
const MUSTARD = "#d9a441";
const SAGE = "#8fa37e";
const TERRACOTTA = "#c8643b";
const MAUVE = "#a9738f";

export const BACKGROUND_MODES = ["off", "blur", "scene"] as const;
export type BackgroundMode = (typeof BACKGROUND_MODES)[number];

/** What the booth does behind the person: nothing, a blur (strength 5–100) or a scene. */
export interface BackgroundSettings {
  mode: BackgroundMode;
  blur: number;
  scene: SceneId;
}

export const DEFAULT_BACKGROUND: BackgroundSettings = { mode: "off", blur: 50, scene: "curtain" };

/** Accepts anything (old sessionStorage) and returns valid background settings. */
export function sanitizeBackground(raw: unknown): BackgroundSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof BackgroundSettings, unknown>>;
  const blur = Number(r.blur);
  return {
    mode: BACKGROUND_MODES.includes(r.mode as BackgroundMode) ? (r.mode as BackgroundMode) : "off",
    blur: Number.isFinite(blur) ? Math.round(Math.min(100, Math.max(5, blur))) : DEFAULT_BACKGROUND.blur,
    scene: SCENE_IDS.includes(r.scene as SceneId) ? (r.scene as SceneId) : DEFAULT_BACKGROUND.scene,
  };
}

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

/** Small seeded random, so a scene looks the same every time. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const curtain: Draw = (ctx, w, h) => {
  const folds = 9;
  const fw = w / folds;
  for (let i = 0; i < folds; i++) {
    const g = ctx.createLinearGradient(i * fw, 0, (i + 1) * fw, 0);
    g.addColorStop(0, RED_DEEP);
    g.addColorStop(0.45, RED);
    g.addColorStop(0.6, "#c9473b");
    g.addColorStop(1, RED_DEEP);
    ctx.fillStyle = g;
    ctx.fillRect(i * fw - 1, 0, fw + 2, h);
  }
  // Valance and a soft spotlight on the middle.
  ctx.fillStyle = RED_DEEP;
  ctx.fillRect(0, 0, w, h * 0.09);
  for (let i = 0; i < folds * 2; i++) {
    ctx.beginPath();
    ctx.arc((i + 0.5) * (w / (folds * 2)), h * 0.09, w / (folds * 4), 0, Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = MUSTARD;
  ctx.fillRect(0, h * 0.09 - 3, w, 3);
  const spot = ctx.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h * 0.55, w * 0.6);
  spot.addColorStop(0, "rgb(255 220 170 / 0.28)");
  spot.addColorStop(1, "rgb(0 0 0 / 0.25)");
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);
};

const retro: Draw = (ctx, w, h) => {
  ctx.fillStyle = MUSTARD;
  ctx.fillRect(0, 0, w, h);
  const band = h / 7;
  const colors = [CREAM, TERRACOTTA, SAGE];
  for (let b = 0; b < 3; b++) {
    ctx.fillStyle = colors[b];
    ctx.beginPath();
    const y0 = band * (1.4 + b * 1.25);
    ctx.moveTo(0, y0);
    for (let x = 0; x <= w; x += w / 60) ctx.lineTo(x, y0 + Math.sin((x / w) * Math.PI * 4) * band * 0.25);
    for (let x = w; x >= 0; x -= w / 60) ctx.lineTo(x, y0 + band * 0.55 + Math.sin((x / w) * Math.PI * 4) * band * 0.25);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "rgb(43 33 28 / 0.12)";
  const r = rng(7);
  for (let i = 0; i < 90; i++) {
    ctx.beginPath();
    ctx.arc(r() * w, r() * h, Math.max(2, w * 0.006), 0, Math.PI * 2);
    ctx.fill();
  }
};

const sunset: Draw = (ctx, w, h) => {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
  sky.addColorStop(0, MAUVE);
  sky.addColorStop(0.55, TERRACOTTA);
  sky.addColorStop(1, MUSTARD);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#f3d27a";
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.66, Math.min(w, h) * 0.2, Math.PI, 0);
  ctx.fill();
  const sea = ctx.createLinearGradient(0, h * 0.66, 0, h);
  sea.addColorStop(0, "#6f93a8");
  sea.addColorStop(1, "#3f5b6b");
  ctx.fillStyle = sea;
  ctx.fillRect(0, h * 0.66, w, h);
  ctx.fillStyle = "rgb(255 236 190 / 0.55)";
  for (let i = 0; i < 6; i++) {
    const y = h * (0.7 + i * 0.045);
    const half = w * (0.16 - i * 0.02);
    ctx.fillRect(w / 2 - half, y, half * 2, Math.max(2, h * 0.008));
  }
};

const bokeh: Draw = (ctx, w, h) => {
  const bg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.75);
  bg.addColorStop(0, "#4a3a30");
  bg.addColorStop(1, INK);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const r = rng(42);
  const tones = ["255 205 120", "255 170 110", "240 225 200", "214 120 110"];
  for (let i = 0; i < 46; i++) {
    const rad = Math.min(w, h) * (0.03 + r() * 0.08);
    const x = r() * w;
    const y = r() * h;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const t = tones[i % tones.length];
    g.addColorStop(0, `rgb(${t} / ${0.35 + r() * 0.35})`);
    g.addColorStop(0.8, `rgb(${t} / 0.18)`);
    g.addColorStop(1, `rgb(${t} / 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
};

const paper: Draw = (ctx, w, h) => {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  const r = rng(3);
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = r() > 0.5 ? "rgb(185 166 135 / 0.16)" : "rgb(255 249 238 / 0.5)";
    ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
  // A thin border, like the booth's cards.
  ctx.strokeStyle = PAPER_DEEP;
  ctx.lineWidth = Math.max(4, w * 0.012);
  ctx.strokeRect(w * 0.04, h * 0.05, w * 0.92, h * 0.9);
  const v = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.75);
  v.addColorStop(0, "rgb(0 0 0 / 0)");
  v.addColorStop(1, "rgb(120 90 60 / 0.22)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
};

const film: Draw = (ctx, w, h) => {
  ctx.fillStyle = "#2e2723";
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, w * 0.55);
  glow.addColorStop(0, "rgb(217 164 65 / 0.22)");
  glow.addColorStop(1, "rgb(0 0 0 / 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  // Sprocket rows top and bottom.
  const hole = Math.max(6, h * 0.035);
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, w, hole * 2.2);
  ctx.fillRect(0, h - hole * 2.2, w, hole * 2.2);
  ctx.fillStyle = PAPER;
  for (let x = hole; x < w; x += hole * 2.4) {
    ctx.fillRect(x, hole * 0.6, hole * 1.2, hole);
    ctx.fillRect(x, h - hole * 1.6, hole * 1.2, hole);
  }
};

export const SCENES: readonly { id: SceneId; label: string; draw: Draw }[] = [
  { id: "curtain", label: "Studio curtain", draw: curtain },
  { id: "retro", label: "Retro wall", draw: retro },
  { id: "sunset", label: "Sunset", draw: sunset },
  { id: "bokeh", label: "City lights", draw: bokeh },
  { id: "paper", label: "Cream paper", draw: paper },
  { id: "film", label: "Film room", draw: film },
];

export const sceneOption = (id: SceneId) => SCENES.find((s) => s.id === id) ?? SCENES[0];

const cache = new Map<string, HTMLCanvasElement>();

/** The scene drawn at `w`×`h`, cached. */
export function sceneCanvas(id: SceneId, w: number, h: number): HTMLCanvasElement {
  const key = `${id}:${w}x${h}`;
  let c = cache.get(key);
  if (!c) {
    c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    sceneOption(id).draw(c.getContext("2d")!, w, h);
    if (cache.size > 12) cache.clear();
    cache.set(key, c);
  }
  return c;
}
