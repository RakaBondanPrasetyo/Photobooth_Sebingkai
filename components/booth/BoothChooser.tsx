"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { BOOTHS, type BoothId, type BoothOption } from "@/lib/booth/options";
import { updateSettings, useBooth } from "@/lib/booth/store";
import { FooterBar, StepHeader, StepSlide } from "./BoothChrome";
import { CameraIcon, CrownIcon, HashIcon, SparklesIcon, UsersIcon } from "./icons";

const ICONS: Record<BoothId, typeof CameraIcon> = {
  free: CameraIcon,
  premium: CrownIcon,
  frame: HashIcon,
  together: UsersIcon,
  filter: SparklesIcon,
};

function BoothCard({ booth, selected, onPick }: { booth: BoothOption; selected: boolean; onPick: () => void }) {
  const Icon = ICONS[booth.id];
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onPick}
      className={`group flex h-full w-full items-center gap-4 rounded-md bg-cream p-3 text-left transition-[translate,box-shadow,border-color] duration-200 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink lg:flex-col lg:items-stretch lg:justify-center lg:gap-3.5 lg:p-4 ${
        selected
          ? "border-[3.5px] border-curtain-red shadow-[8px_8px_0_var(--color-ink)] lg:-translate-y-1"
          : "border-[1.5px] border-(--color-dashed) shadow-[3px_3px_0_var(--color-ink)] hover:-translate-y-1 hover:shadow-[6px_6px_0_var(--color-ink)]"
      }`}
    >
      <span
        className={`grid aspect-square w-[72px] shrink-0 place-items-center rounded-sm text-cream lg:aspect-auto lg:h-[150px] lg:w-full ${booth.tone}`}
      >
        <Icon className="size-8 transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-110 lg:size-11" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5 lg:flex-none lg:gap-3.5">
        <span className="flex items-center justify-between">
          <span className="font-mono text-[11px] tracking-[0.14em] text-muted">BOOTH {booth.number}</span>
          <span
            className={`rounded-xs px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.1em] ${
              booth.badge === "PRO" ? "bg-ink text-cream" : "bg-paper-deep text-ink"
            }`}
          >
            {booth.badge}
          </span>
        </span>
        <span className={`font-display text-2xl leading-tight lg:text-[30px] ${selected ? "italic" : ""}`}>{booth.name}</span>
        <span className="text-[13px] leading-5 text-muted lg:min-h-[63px] lg:text-sm lg:leading-[21px]">{booth.description}</span>
        <span className="mt-1 flex items-center justify-between border-t border-line pt-2.5 lg:mt-0 lg:pt-3.5">
          <span className="font-mono text-[10px] tracking-[0.1em]">{booth.meta}</span>
          <AnimatePresence initial={false} mode="wait">
            {selected ? (
              <motion.span
                key="check"
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.4, opacity: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 22 }}
                className="text-lg leading-none text-curtain-red"
              >
                ✓
              </motion.span>
            ) : (
              <motion.span key="arrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-hidden>
                →
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </span>
    </button>
  );
}

/** Step 01 · Choose (Figma 43:1677 empty, 21:3 + 43:1133/1269/1405/1541 picked). */
export function BoothChooser() {
  const router = useRouter();
  const { settings } = useBooth();
  const picked = BOOTHS.find((b) => b.id === settings.booth) ?? null;
  // Set by Enter/Capture/Keep when the saved session has expired.
  const expired = useSearchParams().get("expired") === "1";

  const next = !picked
    ? { label: "PICK A BOOTH FIRST", onClick: () => undefined, disabled: true }
    : "href" in picked.next
      ? { label: <NextLabel text={picked.next.label} />, onClick: () => router.push((picked.next as { href: string }).href) }
      : { label: <NextLabel text={picked.next.label} />, onClick: () => undefined, disabled: true };

  return (
    <StepSlide step={1}>
      <StepHeader
        eyebrow="STEP 01 OF 05"
        title="Choose Your"
        accent="Experience."
        intro="Every booth makes a strip worth keeping. Pick the one that fits today's moment — you can switch before the flash."
        hint={
          <>
            tap a booth to
            <br />
            step inside&nbsp;&nbsp;↓
          </>
        }
      />
      <div role="radiogroup" aria-label="Booths" className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:mt-12 lg:grid-cols-5 lg:gap-5">
        {BOOTHS.map((b) => (
          <BoothCard key={b.id} booth={b} selected={b.id === picked?.id} onPick={() => updateSettings({ booth: b.id })} />
        ))}
      </div>
      <FooterBar
        step={1}
        summaryLabel="YOU PICKED"
        summary={picked ? picked.picked : "Nothing picked yet"}
        back={{ label: "←  Back", href: "/" }}
        next={next}
        note={
          picked && "comingSoon" in picked.next
            ? picked.next.comingSoon
            : expired && <span role="status">Your last booth session expired, so we started a fresh one.</span>
        }
      />
    </StepSlide>
  );
}

function NextLabel({ text }: { text: string }) {
  return (
    <>
      {text} <span aria-hidden className="text-lg">→</span>
    </>
  );
}
