"use client";

import { useId } from "react";
import { Switch } from "@/components/booth/Controls";

/**
 * Keep · guest's Memory Wall switch (N5, derived from the host's Toggle Row 27:1108):
 * the strip goes to review only when the host and the guest both say yes. The guest's
 * yes is saved on the backend with the guest token (27 Dec 2026), not only told to the host.
 */
export function WallConsent({
  yes,
  onChange,
  hostName,
  hostYes,
  busy,
  ready,
  error,
}: {
  yes: boolean;
  onChange: (v: boolean) => void;
  hostName: string;
  hostYes: boolean;
  /** Saving the answer. */
  busy?: boolean;
  /** False until the host's screen has said which session this is. */
  ready: boolean;
  error?: string | null;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-3">
      <p className="font-mono text-xs font-bold tracking-[0.14em]">MEMORY WALL</p>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p id={id} className="text-sm font-medium">
            Add to the Memory Wall
          </p>
          <p id={`${id}-note`} className="text-xs leading-[18px] text-muted" role="status" aria-live="polite">
            {!ready
              ? `Waiting for ${hostName}'s screen…`
              : yes
                ? hostYes
                  ? `You both said yes — ${hostName} sends it for review.`
                  : `You said yes. It goes up only if ${hostName} says yes too.`
                : "Off by default. It goes up only if you both say yes."}
          </p>
        </div>
        <Switch checked={yes} onChange={onChange} disabled={busy || !ready} aria-labelledby={id} aria-describedby={`${id}-note`} />
      </div>
      {error && <p className="text-xs text-curtain-red">{error}</p>}
    </div>
  );
}
