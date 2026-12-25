"use client";

import { BEATS_PER_BAR, BPM, LOOP_SECONDS, SCORE } from "./score";

/**
 * Background music player. The waltz in `score.ts` is rendered once into a small mono
 * loop (Web Audio, no audio file), then played as one looping source: next to no CPU
 * while the camera and the Together video are running.
 *
 * Browsers only allow sound after a tap, so it starts on the first click or key press,
 * unless this person turned it off before (remembered on this device).
 */

const KEY = "photobooth.music.v1";
const VOLUME = 0.32;
/** Low rate on purpose: small buffer, soft old-record top end. */
const RATE = 22_050;
/** Ringing notes past the end, folded back onto the start so the loop has no seam. */
const TAIL_SECONDS = 2;
const FADE_SECONDS = 0.6;

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let loop: Promise<AudioBuffer> | null = null;
let started = false;
let playing = false;
const listeners = new Set<() => void>();

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function wanted(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

function remember(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Blocked storage: the choice lasts until the page reloads.
  }
}

function setPlaying(v: boolean) {
  playing = v;
  listeners.forEach((l) => l());
}

export async function renderLoop(): Promise<AudioBuffer> {
  const length = Math.round(LOOP_SECONDS * RATE);
  const tail = TAIL_SECONDS * RATE;
  const ac = new OfflineAudioContext(1, length + tail, RATE);
  const beat = 60 / BPM;
  const master = ac.createBiquadFilter();
  master.type = "lowpass";
  master.frequency.value = 5200;
  master.connect(ac.destination);

  const tone = (type: OscillatorType, freq: number, at: number, gain: number, attack: number, decay: number) => {
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    osc.connect(g).connect(master);
    osc.start(at);
    osc.stop(at + attack + decay);
  };

  SCORE.forEach((bar, i) => {
    const t = i * BEATS_PER_BAR * beat;
    tone("sine", hz(bar.bass), t, 0.24, 0.02, 1.3);
    for (const b of [1, 2]) {
      // Rolled a touch, like a hand on the keys.
      bar.chord.forEach((n, k) => tone("triangle", hz(n), t + b * beat + k * 0.012, b === 1 ? 0.055 : 0.045, 0.015, 0.75));
    }
    for (const [b, n, beats] of bar.melody) {
      const at = t + b * beat;
      const ring = 0.7 + beats * beat * 0.6;
      // Music box: a pure note plus two quick, quiet overtones.
      tone("sine", hz(n), at, 0.2, 0.004, ring);
      tone("sine", hz(n) * 2, at, 0.05, 0.003, ring * 0.45);
      tone("sine", hz(n) * 4, at, 0.022, 0.002, 0.16);
    }
  });

  const rendered = (await ac.startRendering()).getChannelData(0);
  const buffer = new AudioBuffer({ length, numberOfChannels: 1, sampleRate: RATE });
  const data = buffer.getChannelData(0);
  data.set(rendered.subarray(0, length));
  for (let i = 0; i < tail; i++) data[i] += rendered[length + i];
  return buffer;
}

/** Must run inside a click/key handler the first time (browser autoplay rules). */
export function playMusic() {
  try {
    if (!ctx || !out) {
      ctx = new AudioContext();
      out = ctx.createGain();
      out.gain.value = 0;
      out.connect(ctx.destination);
    }
    void ctx.resume();
    fade(VOLUME);
    setPlaying(true);
    if (started) return;
    started = true;
    const c = ctx;
    const o = out;
    loop ??= renderLoop();
    loop.then(
      (buffer) => {
        const src = c.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        src.connect(o);
        src.start();
      },
      () => {
        loop = null;
        started = false;
        setPlaying(false);
      },
    );
  } catch {
    // No Web Audio: the site is simply silent.
    setPlaying(false);
  }
}

function fade(to: number) {
  if (!ctx || !out) return;
  const g = out.gain;
  g.cancelScheduledValues(ctx.currentTime);
  g.setTargetAtTime(to, ctx.currentTime, FADE_SECONDS / 3);
}

export function toggleMusic() {
  if (playing) {
    remember(false);
    fade(0);
    setPlaying(false);
    // Stop the audio clock once the fade is over (unless it was turned back on).
    window.setTimeout(() => !playing && void ctx?.suspend(), FADE_SECONDS * 2000);
  } else {
    remember(true);
    playMusic();
  }
}

export const isMusicPlaying = () => playing;
export function subscribeMusic(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

/**
 * Starts the music on the first click/key press and pauses it while the tab is hidden.
 * Clicks on the music button itself are left to the button.
 */
export function armMusic(): () => void {
  const onGesture = (e: Event) => {
    if (e.target instanceof Element && e.target.closest("[data-music-toggle]")) return;
    disarm();
    if (wanted() && !playing) playMusic();
  };
  const disarm = () => {
    document.removeEventListener("click", onGesture, true);
    document.removeEventListener("keydown", onGesture, true);
  };
  const onVisibility = () => {
    if (!playing) return;
    if (document.hidden) void ctx?.suspend();
    else void ctx?.resume();
  };
  document.addEventListener("click", onGesture, true);
  document.addEventListener("keydown", onGesture, true);
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    disarm();
    document.removeEventListener("visibilitychange", onVisibility);
    // Leaving the site pages (e.g. to the admin panel).
    if (playing) {
      fade(0);
      setPlaying(false);
      window.setTimeout(() => !playing && void ctx?.suspend(), FADE_SECONDS * 2000);
    }
  };
}
