"use client";

import type { ReactNode, Ref } from "react";

/**
 * The dark booth interior from Figma (21:553 / 21:696): curtains on both sides, a dashed
 * frame, the live (mirrored) camera behind everything, and slots for the top/bottom rows.
 */
export function BoothInterior({
  videoRef,
  videoFilter = "none",
  showVideo,
  curtains = true,
  top,
  bottom,
  children,
  className = "",
}: {
  videoRef?: Ref<HTMLVideoElement>;
  videoFilter?: string;
  showVideo: boolean;
  curtains?: boolean;
  top?: ReactNode;
  bottom?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative isolate overflow-hidden rounded-md bg-ink shadow-[5px_5px_0_var(--color-ink)] ${className}`}
    >
      {videoRef && (
        <video
          ref={videoRef}
          muted
          playsInline
          autoPlay
          aria-hidden
          className={`absolute inset-0 -z-10 size-full -scale-x-100 object-cover transition-opacity duration-500 ${
            showVideo ? "opacity-100" : "opacity-0"
          }`}
          style={{ filter: videoFilter }}
        />
      )}
      {/* Soft vignette so labels stay readable on any background. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgb(43_33_28/0.55)_100%)]"
      />
      {curtains && (
        <>
          <Curtain className="left-0" />
          <Curtain className="right-0" />
        </>
      )}
      <div className={`relative flex h-full flex-col ${curtains ? "px-6 md:px-14" : "px-4 md:px-6"} py-3 md:py-4`}>
        {top}
        <div className="relative my-3 flex flex-1 flex-col items-center justify-center rounded-sm border-[1.5px] border-dashed border-on-dark/70 p-4 md:my-4">
          {children}
        </div>
        {bottom}
      </div>
    </div>
  );
}

function Curtain({ className }: { className: string }) {
  return (
    <div
      aria-hidden
      className={`absolute inset-y-0 z-10 w-4 md:w-10 ${className}`}
      style={{
        background:
          "repeating-linear-gradient(90deg, var(--color-curtain-red) 0 9px, var(--color-curtain-deep) 9px 11px, var(--color-curtain-red) 11px 13px)",
      }}
    />
  );
}
