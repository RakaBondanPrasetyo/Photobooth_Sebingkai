/**
 * Demo switches for the mock API, so every state on screen can be tried
 * without a backend. Development only: add `?mock=<scenario>` to any URL;
 * it sticks for the tab until `?mock=off`.
 */

export const SCENARIOS = {
  slow: "Every call takes ~2.5 s (loading states)",
  "rate-limit": "Creating a session fails with 429 RATE_LIMITED",
  expired: "The saved session has expired (refresh → back to Step 01)",
  "upload-fail": "Uploading the strip fails",
  "email-fail": "The email is queued, then fails",
  offline: "Every call fails as if the network were down",
  unpaid: "Premium: the QRIS is never paid",
  "qris-expire": "Premium: the QRIS expires after ~20 s without payment",
  "qris-fail": "Premium: the payment fails after ~6 s",
  "wall-auto": "Memory Wall: a strip sent to the wall is approved ~10 s later (no admin needed)",
  "wall-pending": "Memory Wall: a strip stays waiting for review (the default since the admin panel exists)",
  "wall-reject": "Memory Wall: a strip sent to the wall is rejected after ~6 s",
} as const;

export type Scenario = keyof typeof SCENARIOS;

const KEY = "photobooth.mock.scenario";

const isScenario = (v: string | null): v is Scenario => !!v && v in SCENARIOS;

export function readScenario(): Scenario | null {
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") return null;
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("mock");
    if (fromUrl === "off") sessionStorage.removeItem(KEY);
    else if (isScenario(fromUrl)) sessionStorage.setItem(KEY, fromUrl);
    const saved = sessionStorage.getItem(KEY);
    return isScenario(saved) ? saved : null;
  } catch {
    return null;
  }
}
