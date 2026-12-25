"use client";

import { BEATS_PER_BAR, BPM, LOOP_SECONDS, SCORE } from "./score";

/**
 * Background music player. The lo-fi beat in `score.ts` is rendered once into a small mono
 * loop (Web Audio, no audio file), then played as one looping source: next to no CPU
 * while the camera and the Together video are running.
 *
 * Browsers only allow sound after a tap, so it starts on the first click or key press,
 * unless this person turned it off before (remembered on this device).
 */

const KEY = "photobooth.music.v1";
const VOLUME = 0.22;
/** Low rate on purpose: small buffer, soft lo-fi top end. */
const RATE = 22_050;
/** Room for notes that ring past their bar. */
const TAIL_SECONDS = 2.5;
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

/** Small seeded generator: the crackle and drum noise are the same on every visit. */
function seeded(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 2 ** 32;
  };
}

/** Off-beats land late (60/40), which is most of the lo-fi feel. */
const swing = (beat: number) => (beat % 1 === 0.5 ? beat + 0.1 : beat);

/** One bar plus its ringing tail. Bars are rendered apart: one graph with every note is ~10x slower. */
async function renderBar(i: number, noise: AudioBuffer, random: () => number): Promise<Float32Array> {
  const bar = SCORE[i];
  const last = i === SCORE.length - 1;
  const beat = 60 / BPM;
  const time = (b: number) => swing(b) * beat;
  const ac = new OfflineAudioContext(1, Math.ceil((BEATS_PER_BAR * beat + TAIL_SECONDS) * RATE), RATE);

  const master = ac.createBiquadFilter();
  master.type = "lowpass";
  master.frequency.value = 6500;
  master.connect(ac.destination);
  // The keys go through a darker filter and dip under every kick.
  const keys = ac.createGain();
  const warm = ac.createBiquadFilter();
  warm.type = "lowpass";
  warm.frequency.value = 2200;
  keys.connect(warm).connect(master);
  // Tape wobble: every note drifts a few cents while it rings (cheaper than an LFO node).
  const drift = (at: number) => 8 * Math.sin((i * BEATS_PER_BAR * beat + at) * 3.4);

  const envelope = (at: number, gain: number, attack: number, decay: number, to: AudioNode) => {
    const g = ac.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    g.connect(to);
    return g;
  };
  const tone = (type: OscillatorType, freq: number, at: number, gain: number, attack: number, decay: number, to: AudioNode) => {
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    if (decay > 0.5) {
      osc.detune.setValueAtTime(drift(at), at);
      osc.detune.linearRampToValueAtTime(drift(at + decay), at + decay);
    } else osc.detune.value = drift(at);
    osc.connect(envelope(at, gain, attack, decay, to));
    osc.start(at);
    osc.stop(at + attack + decay);
  };
  /** Electric piano: a round note, a soft octave and a short bell on the attack. */
  const piano = (midi: number, at: number, gain: number, ring: number) => {
    tone("sine", hz(midi), at, gain, 0.008, ring, keys);
    tone("triangle", hz(midi), at, gain * 0.35, 0.008, ring * 0.6, keys);
    tone("sine", hz(midi) * 2, at, gain * 0.18, 0.004, ring * 0.35, keys);
    tone("sine", hz(midi) * 5, at, gain * 0.1, 0.002, 0.09, keys);
  };
  const hit = (at: number, gain: number, decay: number, type: BiquadFilterType, freq: number) => {
    const src = ac.createBufferSource();
    src.buffer = noise;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    src.connect(f).connect(envelope(at, gain, 0.002, decay, master));
    src.start(at, random() * 0.5, decay + 0.05);
  };
  const kick = (at: number, gain: number) => {
    const osc = ac.createOscillator();
    osc.frequency.setValueAtTime(115, at);
    osc.frequency.exponentialRampToValueAtTime(46, at + 0.09);
    osc.connect(envelope(at, gain, 0.003, 0.26, master));
    osc.start(at);
    osc.stop(at + 0.3);
    keys.gain.setValueAtTime(1, at);
    keys.gain.linearRampToValueAtTime(0.62, at + 0.03);
    keys.gain.linearRampToValueAtTime(1, at + 0.28);
  };

  // Chords: a long one, then a lighter push before beat 3; each hand slightly rolled.
  bar.chord.forEach((n, k) => {
    piano(n, time(0) + k * 0.018, 0.085, 2.1);
    if (!last) piano(n, time(2.5) + k * 0.012, 0.05, 1.1);
  });
  tone("sine", hz(bar.bass), time(0), 0.3, 0.015, 1.1, master);
  tone("sine", hz(bar.bass), time(2.5), 0.22, 0.015, 0.7, master);
  for (const [b, n, beats] of bar.melody) piano(n, time(b), 0.13, 0.5 + beats * beat);

  // Drums: they rest in the last bar, so the loop breathes before it starts over.
  if (!last) {
    kick(time(0), 0.5);
    kick(time(i % 2 ? 1.5 : 2.5), 0.38);
    for (const b of [1, 3]) {
      hit(time(b) + 0.012, 0.2, 0.15, "bandpass", 1700);
      tone("triangle", 185, time(b) + 0.012, 0.09, 0.002, 0.09, master);
    }
    for (let b = 0; b < BEATS_PER_BAR; b += 0.5) hit(time(b), b % 1 ? 0.045 : 0.07, 0.045, "highpass", 6000);
  }
  return (await ac.startRendering()).getChannelData(0);
}

export async function renderLoop(): Promise<AudioBuffer> {
  const length = Math.round(LOOP_SECONDS * RATE);
  const random = seeded(25);
  const noise = new AudioBuffer({ length: RATE, numberOfChannels: 1, sampleRate: RATE });
  const grain = noise.getChannelData(0);
  for (let i = 0; i < grain.length; i++) grain[i] = random() * 2 - 1;

  const buffer = new AudioBuffer({ length, numberOfChannels: 1, sampleRate: RATE });
  const data = buffer.getChannelData(0);
  for (let i = 0; i < SCORE.length; i++) {
    const part = await renderBar(i, noise, random);
    const from = Math.round((i * length) / SCORE.length);
    // The last bar's tail folds back onto the first bar.
    for (let j = 0; j < part.length; j++) data[(from + j) % length] += part[j];
  }

  // Old record: a breath of hiss and a few soft pops a second.
  for (let i = 0; i < length; i++) data[i] += (random() * 2 - 1) * 0.0025;
  for (let n = Math.round(LOOP_SECONDS * 5); n > 0; n--) {
    const at = Math.floor(random() * (length - 40));
    const loud = 0.01 + random() ** 4 * 0.05;
    for (let j = 0; j < 40; j++) data[at + j] += (random() * 2 - 1) * loud * Math.exp(-j / 8);
  }
  // Even level whatever the mix adds up to.
  let peak = 0;
  for (const v of data) peak = Math.max(peak, Math.abs(v));
  for (let i = 0; i < length; i++) data[i] *= 0.8 / peak;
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
