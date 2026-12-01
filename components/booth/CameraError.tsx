"use client";

import { useSyncExternalStore } from "react";
import { type BrowserId, type CameraErrorKind, detectBrowser, PERMISSION_STEPS } from "@/lib/camera/errors";
import { primaryButton } from "@/components/ui/Button";
import { CameraOffIcon } from "./icons";

const COPY: Record<CameraErrorKind, { title: string; body: string }> = {
  denied: {
    title: "The camera is blocked.",
    body: "Your browser said no to the camera for this site. Allow it once and the booth lights back up — nothing is recorded until the countdown.",
  },
  "not-found": {
    title: "We can't find a camera.",
    body: "Plug in a webcam or switch to a phone or laptop with a front camera, then try again.",
  },
  "in-use": {
    title: "Another app has the camera.",
    body: "Close Zoom, Meet, or any other tab using the camera, then try again.",
  },
  unsupported: {
    title: "This browser can't open the camera.",
    body: "Try the latest Chrome, Safari, Edge, or Firefox.",
  },
  insecure: {
    title: "The camera needs a secure page.",
    body: "Open photo/booth with https:// in the address bar and try again.",
  },
  unknown: {
    title: "The camera didn't start.",
    body: "Something went wrong while opening the camera. Give it another try.",
  },
};

const useBrowser = () =>
  useSyncExternalStore<BrowserId>(
    () => () => undefined,
    () => detectBrowser(navigator.userAgent),
    () => "other",
  );

/**
 * Camera error screen (not in Figma; derived from the booth interior, §4.7).
 * Rendered inside the dark booth so the step keeps its layout.
 */
export function CameraError({ kind, onRetry }: { kind: CameraErrorKind; onRetry: () => void }) {
  const browser = useBrowser();
  const help = PERMISSION_STEPS[browser];
  const { title, body } = COPY[kind];
  return (
    <div role="alert" className="flex max-w-[440px] flex-col items-center gap-3 py-4 text-center text-on-dark">
      <span className="grid size-14 place-items-center rounded-full border-[1.5px] border-dashed border-step-mustard text-step-mustard">
        <CameraOffIcon className="size-7" />
      </span>
      <p className="font-mono text-[10px] font-bold tracking-[0.16em] text-step-mustard">CAMERA OFF</p>
      <h2 className="font-display text-2xl leading-tight italic md:text-[28px]">{title}</h2>
      <p className="text-sm leading-[22px] text-on-dark/75">{body}</p>
      {kind === "denied" && (
        <div className="mt-1 w-full rounded-md bg-cream/8 p-4 text-left">
          <p className="mb-2 font-mono text-[10px] tracking-[0.14em] text-on-dark/60">ON {help.name.toUpperCase()}</p>
          <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm leading-5">
            {help.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
      )}
      <button type="button" onClick={onRetry} className={`${primaryButton} mt-2 px-6 py-3 text-sm tracking-[0.12em]`}>
        TRY AGAIN
      </button>
    </div>
  );
}
