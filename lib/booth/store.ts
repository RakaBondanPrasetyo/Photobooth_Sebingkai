"use client";

import { useSyncExternalStore } from "react";
import { type BoothSettings, DEFAULT_SETTINGS, sanitizeSettings } from "./session";

/**
 * Booth state shared by Step 01–05 and Filter Lab.
 * Settings survive a refresh (sessionStorage); photos live in memory only until
 * sessions move to lib/api in phase 3 (IMPLEMENTATION_PLAN.md §4.7).
 */

export interface Shot {
  /** Mirrored, unfiltered frame as captured. Filters are applied when the strip is composed. */
  canvas: HTMLCanvasElement;
  /** JPEG data URL of `canvas` for <img>. */
  url: string;
}

export interface BoothState {
  settings: BoothSettings;
  shots: (Shot | null)[];
  retakes: number[];
}

const STORAGE_KEY = "photobooth.booth.v1";
const SERVER_STATE: BoothState = { settings: DEFAULT_SETTINGS, shots: [], retakes: [] };

let state: BoothState | null = null;
const listeners = new Set<() => void>();

function load(): BoothState {
  let settings = DEFAULT_SETTINGS;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) settings = sanitizeSettings(JSON.parse(raw));
  } catch {
    // Private mode or bad JSON: start fresh.
  }
  return { settings, shots: [], retakes: [] };
}

function current(): BoothState {
  if (!state) state = load();
  return state;
}

function set(next: BoothState) {
  const prev = current();
  state = next;
  if (next.settings !== prev.settings) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next.settings));
    } catch {
      // Storage full or blocked: the session still works in memory.
    }
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useBooth(): BoothState {
  return useSyncExternalStore(subscribe, current, () => SERVER_STATE);
}

export const getBooth = current;

export function updateSettings(patch: Partial<BoothSettings>) {
  const s = current();
  set({ ...s, settings: { ...s.settings, ...patch } });
}

export function setShot(pose: number, shot: Shot) {
  const s = current();
  const shots = [...s.shots];
  shots[pose] = shot;
  set({ ...s, shots });
}

/** Clears a pose so it is shot again, and counts the retake. */
export function retakePose(pose: number) {
  const s = current();
  const shots = [...s.shots];
  shots[pose] = null;
  const retakes = [...s.retakes];
  retakes[pose] = (retakes[pose] ?? 0) + 1;
  set({ ...s, shots, retakes });
}

/** Drop photos (e.g. layout changed or a new strip). Settings stay. */
export function clearShots() {
  const s = current();
  if (!s.shots.length && !s.retakes.length) return;
  set({ ...s, shots: [], retakes: [] });
}
