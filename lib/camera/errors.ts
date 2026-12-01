/** Why the camera could not start; each kind has its own error screen copy. */
export type CameraErrorKind = "denied" | "not-found" | "in-use" | "unsupported" | "insecure" | "unknown";

export function classifyCameraError(err: unknown): CameraErrorKind {
  const name = err && typeof err === "object" && "name" in err ? String((err as { name: unknown }).name) : "";
  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return "denied";
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "OverconstrainedError":
      return "not-found";
    case "NotReadableError":
    case "TrackStartError":
    case "AbortError":
      return "in-use";
    case "TypeError":
      return "unsupported";
    default:
      return "unknown";
  }
}

export type BrowserId = "chrome" | "edge" | "firefox" | "safari-ios" | "safari" | "samsung" | "other";

export function detectBrowser(ua: string): BrowserId {
  if (/SamsungBrowser/i.test(ua)) return "samsung";
  if (/Edg\//i.test(ua)) return "edge";
  if (/Firefox|FxiOS/i.test(ua)) return "firefox";
  if (/iPhone|iPad|iPod/i.test(ua)) return "safari-ios"; // every iOS browser uses Safari's camera permission
  if (/Chrome|CriOS|Chromium/i.test(ua)) return "chrome";
  if (/Safari/i.test(ua)) return "safari";
  return "other";
}

/** Step-by-step help to allow the camera again, per browser. */
export const PERMISSION_STEPS: Record<BrowserId, { name: string; steps: string[] }> = {
  chrome: {
    name: "Chrome",
    steps: [
      "Click the camera or lock icon at the left of the address bar.",
      "Set Camera to Allow.",
      "Reload this page.",
    ],
  },
  edge: {
    name: "Edge",
    steps: ["Click the lock icon at the left of the address bar.", "Set Camera to Allow.", "Reload this page."],
  },
  firefox: {
    name: "Firefox",
    steps: [
      "Click the camera icon with a line through it in the address bar.",
      "Remove the block for Camera.",
      "Reload this page and choose Allow.",
    ],
  },
  safari: {
    name: "Safari",
    steps: ["Open Safari → Settings for This Website.", "Set Camera to Allow.", "Reload this page."],
  },
  "safari-ios": {
    name: "iPhone / iPad",
    steps: [
      "Tap “aA” in the address bar, then Website Settings.",
      "Set Camera to Allow.",
      "If it is missing: Settings → Safari → Camera → Allow, then reload.",
    ],
  },
  samsung: {
    name: "Samsung Internet",
    steps: ["Tap the lock icon in the address bar, then Permissions.", "Turn on Camera.", "Reload this page."],
  },
  other: {
    name: "your browser",
    steps: ["Open the site settings from the address bar.", "Allow the camera for this site.", "Reload this page."],
  },
};
