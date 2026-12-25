"use client";

import { useEffect, useSyncExternalStore } from "react";
import { armMusic, isMusicPlaying, subscribeMusic, toggleMusic } from "@/lib/audio/music";

/**
 * Background music on/off (owner request, 25 Dec 2026; derived control, not in Figma).
 * Fixed in the corner so it can be muted from anywhere, below every dialog.
 */
export function MusicToggle() {
  const playing = useSyncExternalStore(subscribeMusic, isMusicPlaying, () => false);
  useEffect(() => armMusic(), []);

  return (
    <button
      type="button"
      data-music-toggle
      onClick={toggleMusic}
      aria-pressed={playing}
      aria-label="Background music"
      title={playing ? "Music on" : "Music off"}
      className="fixed bottom-3 left-3 z-30 grid size-11 place-items-center rounded-full border-[1.5px] border-ink bg-cream text-ink shadow-[2px_2px_0_var(--color-ink)] transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:translate-y-px md:bottom-5 md:left-7"
    >
      <svg viewBox="0 0 24 24" className={`size-5 ${playing ? "text-curtain-red" : "text-muted"}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M9 18V6l10-2v12" />
        <circle cx="6.5" cy="18" r="2.5" />
        <circle cx="16.5" cy="16" r="2.5" />
        {!playing && <path d="M4 4l16 16" />}
      </svg>
    </button>
  );
}
