"use client";

/**
 * Background blur and scenes (owner decision 28 Dec 2026). MediaPipe's selfie segmenter
 * finds the person in each camera frame on this device; a canvas draws the blurred camera
 * or a scene behind them, and its stream replaces the camera for the booth pages, the
 * photos, the live clips and the Together video. Nothing is sent anywhere.
 *
 * The model (~250 KB) loads only when someone picks Blur or Scene. If it can't load, or the
 * device can't keep up, the booth falls back to the plain camera and says why.
 */
import type { ImageSegmenter } from "@mediapipe/tasks-vision";
import { type BackgroundSettings, sceneCanvas } from "./scenes";

/** Must match the exact version in package.json (the JS and the WASM come as a pair). */
const VERSION = "1.4.0";
const WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`;
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite";

/** Output size cap: photos are grabbed at most 1280 wide anyway. */
const MAX_WIDTH = 1280;
/** Average time per frame above this means the device can't keep up. */
const SLOW_MS = 70;
/** The first frames are slow everywhere (model and GPU warm-up): not counted. */
const WARMUP_FRAMES = 20;
/** Frames measured before judging. */
const JUDGE_AFTER = 30;

export type BackgroundStatus = "off" | "loading" | "on" | "failed" | "slow";

let loading: Promise<ImageSegmenter | null> | null = null;

function loadSegmenter(): Promise<ImageSegmenter | null> {
  loading ??= (async () => {
    try {
      const { ImageSegmenter, FilesetResolver } = await import("@mediapipe/tasks-vision");
      const files = await FilesetResolver.forVisionTasks(WASM_URL);
      const make = (delegate: "GPU" | "CPU") =>
        ImageSegmenter.createFromOptions(files, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate },
          runningMode: "VIDEO",
          outputConfidenceMasks: true,
          outputCategoryMask: false,
        });
      return await make("GPU").catch(() => make("CPU"));
    } catch {
      loading = null; // a later try may work (offline for a moment)
      return null;
    }
  })();
  return loading;
}

/** Person confidence (0–1) to mask alpha, with a firmer edge than the raw model output. */
export function maskAlpha(confidence: number): number {
  const v = (confidence - 0.35) / 0.4;
  return Math.round(Math.min(1, Math.max(0, v)) * 255);
}

class Processor {
  readonly output: MediaStream;
  private readonly video: HTMLVideoElement;
  private readonly out: HTMLCanvasElement;
  private readonly person = document.createElement("canvas");
  private readonly mask = document.createElement("canvas");
  private readonly small = document.createElement("canvas");
  private maskData: ImageData | null = null;
  private raf = 0;
  private frames = 0;
  private avg = 0;
  private stopped = false;
  private lastTs = 0;

  constructor(
    readonly raw: MediaStream,
    private readonly segmenter: ImageSegmenter,
    public effect: BackgroundSettings,
    private readonly onSlow: () => void,
  ) {
    const s = raw.getVideoTracks()[0]?.getSettings() ?? {};
    const scale = Math.min(1, MAX_WIDTH / (s.width || MAX_WIDTH));
    this.out = document.createElement("canvas");
    this.out.width = Math.round((s.width || 1280) * scale);
    this.out.height = Math.round((s.height || 720) * scale);
    this.person.width = this.out.width;
    this.person.height = this.out.height;
    // A video element that is not in the page may not decode on iOS: keep it in, invisible.
    this.video = document.createElement("video");
    this.video.muted = true;
    this.video.playsInline = true;
    this.video.srcObject = raw;
    this.video.setAttribute("aria-hidden", "true");
    Object.assign(this.video.style, { position: "fixed", width: "1px", height: "1px", opacity: "0", pointerEvents: "none", left: "0", top: "0" });
    document.body.appendChild(this.video);
    void this.video.play().catch(() => undefined);
    this.draw(); // a first frame before the stream starts
    this.output = this.out.captureStream(30);
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = () => {
    if (this.stopped) return;
    if (!this.raw.active) return this.stop();
    this.raf = requestAnimationFrame(this.tick);
    const v = this.video;
    if (v.readyState < 2 || !v.videoWidth) return;
    const t0 = performance.now();
    const ts = Math.max(t0, this.lastTs + 1);
    this.lastTs = ts;
    try {
      this.segmenter.segmentForVideo(v, ts, (res) => {
        const m = res.confidenceMasks?.[0];
        if (!m) return;
        const data = m.getAsFloat32Array();
        if (this.mask.width !== m.width || this.mask.height !== m.height) {
          this.mask.width = m.width;
          this.mask.height = m.height;
          this.maskData = new ImageData(m.width, m.height);
        }
        const px = this.maskData!.data;
        for (let i = 0; i < data.length; i++) px[i * 4 + 3] = maskAlpha(data[i]);
        this.mask.getContext("2d")!.putImageData(this.maskData!, 0, 0);
      });
    } catch {
      return; // one bad frame: keep the last mask
    }
    this.draw();
    const spent = performance.now() - t0;
    this.frames++;
    if (this.frames <= WARMUP_FRAMES) return;
    const n = this.frames - WARMUP_FRAMES;
    this.avg = n === 1 ? spent : this.avg * 0.9 + spent * 0.1;
    if (n >= JUDGE_AFTER && this.avg > SLOW_MS) this.onSlow();
  };

  private draw() {
    const { width: w, height: h } = this.out;
    const ctx = this.out.getContext("2d")!;
    const v = this.video;
    if (!v.videoWidth || !this.maskData) {
      // No mask yet: show the plain camera rather than a blank frame.
      if (v.videoWidth) ctx.drawImage(v, 0, 0, w, h);
      return;
    }
    // 1. What goes behind the person.
    if (this.effect.mode === "scene") {
      // Mirrored here, because the booth mirrors the camera back (preview and photos).
      ctx.save();
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(sceneCanvas(this.effect.scene, w, h), 0, 0);
      ctx.restore();
    } else {
      this.drawBlur(ctx, w, h);
    }
    // 2. The person, cut out by the mask (scaled up smoothly for soft edges).
    const p = this.person.getContext("2d")!;
    p.globalCompositeOperation = "source-over";
    p.clearRect(0, 0, w, h);
    p.drawImage(v, 0, 0, w, h);
    p.globalCompositeOperation = "destination-in";
    p.imageSmoothingEnabled = true;
    p.drawImage(this.mask, 0, 0, w, h);
    p.globalCompositeOperation = "source-over";
    ctx.drawImage(this.person, 0, 0);
  }

  /** Blur strength 5–100. Uses the canvas blur filter, or a shrink-and-stretch where it's missing (older Safari). */
  private drawBlur(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const k = this.effect.blur / 100;
    if (typeof ctx.filter === "string") {
      ctx.filter = `blur(${Math.round(2 + k * 28)}px)`;
      // Drawn a little larger, so the blur doesn't pull a dark edge in.
      ctx.drawImage(this.video, -20, -20, w + 40, h + 40);
      ctx.filter = "none";
      return;
    }
    const f = 1 + k * 15;
    this.small.width = Math.max(8, Math.round(w / f));
    this.small.height = Math.max(8, Math.round(h / f));
    const s = this.small.getContext("2d")!;
    s.imageSmoothingEnabled = true;
    s.drawImage(this.video, 0, 0, this.small.width, this.small.height);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.small, 0, 0, w, h);
  }

  stop() {
    if (this.stopped) return;
    this.stopped = true;
    cancelAnimationFrame(this.raf);
    this.output.getTracks().forEach((t) => t.stop());
    this.video.srcObject = null;
    this.video.remove();
  }
}

/* ---------- Store: one effect for the camera that is open ---------- */

interface Snapshot {
  status: BackgroundStatus;
  /** The stream to show and send: the plain camera, or the processed one. */
  output: MediaStream | null;
}

let snapshot: Snapshot = { status: "off", output: null };
const listeners = new Set<() => void>();
let raw: MediaStream | null = null;
let effect: BackgroundSettings | null = null;
let owner: symbol | null = null;
let processor: Processor | null = null;
/** Once a device is too slow, don't try again in this tab. */
let tooSlow = false;
let generation = 0;

function set(next: Snapshot) {
  if (next.status === snapshot.status && next.output === snapshot.output) return;
  snapshot = next;
  listeners.forEach((l) => l());
}

function stopProcessor() {
  processor?.stop();
  processor = null;
}

function apply() {
  const gen = ++generation;
  if (!raw || !raw.active) {
    stopProcessor();
    return set({ status: "off", output: null });
  }
  if (!effect || effect.mode === "off") {
    stopProcessor();
    return set({ status: "off", output: raw });
  }
  if (tooSlow) {
    stopProcessor();
    return set({ status: "slow", output: raw });
  }
  if (processor && processor.raw === raw) {
    processor.effect = effect;
    return set({ status: "on", output: processor.output });
  }
  stopProcessor();
  set({ status: "loading", output: raw });
  const forRaw = raw;
  void loadSegmenter().then((segmenter) => {
    if (gen !== generation || raw !== forRaw || !effect || effect.mode === "off") return;
    if (!segmenter) return set({ status: "failed", output: forRaw });
    processor = new Processor(forRaw, segmenter, effect, () => {
      tooSlow = true;
      apply();
    });
    set({ status: "on", output: processor.output });
  });
}

/**
 * Called by the booth page that has the camera open. The latest caller owns the effect;
 * `release` only resets it if no newer page took over (pages overlap while moving on).
 */
export function claimBackground(stream: MediaStream, next: BackgroundSettings | null): symbol {
  const id = Symbol("camera");
  owner = id;
  raw = stream;
  effect = next;
  apply();
  return id;
}

export function updateBackground(id: symbol, next: BackgroundSettings | null) {
  if (owner !== id) return;
  const same = effect && next && effect.mode === next.mode && effect.blur === next.blur && effect.scene === next.scene;
  effect = next;
  if (same) return;
  // Strength or scene changes on a running processor need no restart.
  if (processor && next && next.mode !== "off" && snapshot.status === "on") {
    processor.effect = next;
    return;
  }
  apply();
}

export function releaseBackground(id: symbol) {
  if (owner !== id) return;
  owner = null;
  // The camera stays open a moment for the next page; the processor stops with it.
}

export function backgroundSnapshot(): Snapshot {
  return snapshot;
}

export function subscribeBackground(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** "Try again" after the model failed to load (it may have been a moment offline). */
export function retryBackground() {
  if (snapshot.status === "failed") apply();
}
