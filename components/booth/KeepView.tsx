"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { primaryButton, primaryDisabled } from "@/components/ui/Button";
import { filterOption, posePrompt } from "@/lib/booth/options";
import { canRetake, isComplete, retakesLeft } from "@/lib/booth/session";
import { endSession, getBooth, retakePose, useBooth } from "@/lib/booth/store";
import { composeGif, composePdf, composeStrip, downloadBlob, type StripInput, toBlob } from "@/lib/compose/draw";
import { FooterBar, StageTop, StepHeader, StepSlide } from "./BoothChrome";
import { useToday } from "./Controls";
import { DownloadIcon } from "./icons";
import { EmailStatus } from "./EmailStatus";
import { useFilterCss } from "./StripPreview";
import { useSessionGuard } from "./useSessionGuard";
import { useStripDelivery } from "./useStripDelivery";
import { useBoothLook } from "./useStripDesign";

type Format = "png" | "gif" | "pdf";

/** Step 05 · Keep (Figma 27:905). Share link + Memory Wall toggle arrive in phase 5 (§4.7). */
export function KeepView() {
  const router = useRouter();
  useSessionGuard();
  const { settings, shots, retakes, version, restored } = useBooth();
  const date = useToday();
  const look = useBoothLook(settings);
  const { poses, design: g } = look;
  const complete = isComplete(shots, poses);
  // Premium is printed in HD: 1200×3600 (K6).
  const scale = look.premium ? 2 : 1;
  const filter = filterOption(settings.filter);
  const { css, defs } = useFilterCss(settings.filter, settings.filterIntensity);

  const [strip, setStrip] = useState<{ canvas: HTMLCanvasElement; url: string; version: number } | null>(null);
  const [gif, setGif] = useState<{ blob: Blob; url: string } | null>(null);
  const [format, setFormat] = useState<Format>("png");
  const [busy, setBusy] = useState(false);
  const [picker, setPicker] = useState(false);
  const closePicker = useCallback(() => setPicker(false), []);
  const { delivery, retry, resend } = useStripDelivery(
    // Only the strip composed from the current photos (a retake bumps the version).
    complete && strip?.version === version ? strip.canvas : null,
    version,
  );

  useEffect(() => {
    if (!complete || !date || !g) return;
    let cancelled = false;
    let gifUrl: string | null = null;
    const input: StripInput = {
      shots: shots.slice(0, poses).map((s) => s!.canvas),
      design: g,
      filter: settings.filter,
      filterIntensity: settings.filterIntensity,
      caption: settings.caption,
      date,
    };
    composeStrip(input, scale).then((canvas) => {
      if (!cancelled) setStrip({ canvas, url: canvas.toDataURL("image/png"), version });
    });
    composeGif(input).then((blob) => {
      if (cancelled) return;
      gifUrl = URL.createObjectURL(blob);
      setGif({ blob, url: gifUrl });
    });
    return () => {
      cancelled = true;
      if (gifUrl) URL.revokeObjectURL(gifUrl);
    };
  }, [complete, date, shots, poses, settings, version, g, scale]);

  async function download() {
    if (!strip) return;
    setBusy(true);
    try {
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      if (format === "png") downloadBlob(await toBlob(strip.canvas), `photobooth-strip-${stamp}.png`);
      if (format === "gif" && gif) downloadBlob(gif.blob, `photobooth-poses-${stamp}.gif`);
      if (format === "pdf") downloadBlob(await composePdf(strip.canvas, g!.inches), `photobooth-strip-${stamp}.pdf`);
    } finally {
      setBusy(false);
    }
  }

  function startOver() {
    // The next strip is a new session (and a new email).
    endSession();
    router.push("/booth");
  }

  const formats: { id: Format; title: string; sub: string }[] = [
    { id: "png", title: "Strip", sub: `PNG${look.premium ? " HD" : ""} · ${g?.inches.w ?? 2}×${g?.inches.h ?? 6} in` },
    { id: "gif", title: "Animated", sub: "GIF · loop" },
    { id: "pdf", title: "Print-ready", sub: `PDF · ${look.premium ? "600" : "300"} dpi` },
  ];
  const buttonLabel = { png: "DOWNLOAD STRIP", gif: "DOWNLOAD GIF", pdf: "DOWNLOAD PDF" }[format];

  return (
    <StepSlide step={5}>
      {defs}
      <StepHeader
        eyebrow="STEP 05 OF 05"
        title="Keep Your"
        accent="Memories."
        hint={
          <>
            fresh from
            <br />
            the booth!&nbsp;&nbsp;↙
          </>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[760fr_512fr] lg:gap-6">
        {/* Result stage (27:1021) */}
        <section
          aria-label="Your strip"
          className="flex min-h-[460px] flex-col gap-4 rounded-md bg-ink p-4 shadow-[5px_5px_0_var(--color-ink)] md:p-5 lg:h-[580px]"
        >
          <StageTop
            left={complete ? "DEVELOPED" : "NOT DEVELOPED"}
            dot={complete ? "bg-step-sage" : "bg-silver-deep"}
            right={`${poses} SHOTS · ${g?.inches.w ?? 2}×${g?.inches.h ?? 6} IN · ${look.premium ? "600" : "300"} DPI`}
          />
          {complete ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-8 sm:flex-row sm:gap-12">
              <div className={`${!look.premium && settings.layout === "2x2" ? "w-[min(260px,62vw)]" : "w-[min(150px,40vw)]"} -rotate-3`}>
                {strip ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local data URL from canvas
                  <img
                    src={strip.url}
                    alt={`Your ${poses}-pose strip, ${look.lookLabel}${settings.caption ? `: ${settings.caption}` : ""}`}
                    className="animate-develop w-full shadow-[0_14px_30px_rgb(0_0_0/0.5)]"
                  />
                ) : (
                  <div className="aspect-[1/3] w-full animate-pulse bg-on-dark/10" style={{ aspectRatio: g ? `${g.width}/${g.height}` : "1/3" }} />
                )}
              </div>
              <figure className="flex flex-col items-center gap-3">
                <div className="w-[min(240px,64vw)] rotate-3 bg-cream p-3 pb-4 shadow-[0_14px_30px_rgb(0_0_0/0.5)]">
                  <div className="relative aspect-[4/3] overflow-hidden bg-paper-deep">
                    {gif ? (
                      // eslint-disable-next-line @next/next/no-img-element -- local blob URL
                      <img src={gif.url} alt="Your poses as a looping GIF" className="size-full object-cover" />
                    ) : (
                      <div className="size-full animate-pulse" />
                    )}
                    <span className="absolute right-2 bottom-2 rounded-xs bg-ink px-1.5 py-0.5 font-mono text-[10px] font-bold text-cream">
                      GIF
                    </span>
                  </div>
                  <figcaption className="mt-2 font-hand text-xl text-ink">all {poses} poses, looping</figcaption>
                </div>
                <p className="text-center font-display text-[15px] leading-5 text-step-mustard italic">
                  bonus: your poses
                  <br />
                  as a tiny movie ↑
                </p>
              </figure>
            </div>
          ) : !restored ? (
            <div className="flex flex-1 items-center justify-center" aria-busy="true">
              <div className="aspect-[1/3] w-[min(150px,40vw)] animate-pulse bg-on-dark/10" />
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center text-on-dark">
              <p className="font-display text-2xl italic md:text-[28px]">No strip in the dryer yet.</p>
              <p className="max-w-[340px] text-sm text-on-dark/70">
                We couldn&apos;t find the photos for this strip on this device. Step back into the booth to shoot again.
              </p>
              <Link href="/booth/enter" className={`${primaryButton} mt-2 px-6 py-3 text-sm tracking-[0.12em]`}>
                ENTER THE BOOTH →
              </Link>
            </div>
          )}
        </section>

        {/* Keep panel (27:1063) */}
        <section
          aria-label="Download"
          className="flex flex-col gap-5 rounded-md border-[1.5px] border-(--color-dashed) bg-cream px-5 py-6 shadow-[3px_3px_0_var(--color-ink)] md:px-7"
        >
          <div>
            <p className="font-mono text-[11px] tracking-[0.16em] text-muted">YOUR STRIP IS READY</p>
            <h2 className="mt-1 font-display text-[32px] leading-tight italic md:text-[36px]">Developed &amp; dried.</h2>
          </div>
          <ul className="flex flex-wrap gap-2 text-xs font-medium">
            <li className="rounded-full bg-paper-deep px-3 py-1.5">{look.premium ? "Premium booth · HD" : "Free booth"}</li>
            <li className="flex items-center gap-1.5 rounded-full bg-paper-deep px-3 py-1.5">
              <span aria-hidden className="size-2.5 rounded-full ring-1 ring-line" style={{ background: g?.fill }} />
              {look.lookLabel}
            </li>
            <li className="flex items-center gap-1.5 rounded-full bg-paper-deep px-3 py-1.5">
              <span aria-hidden className="size-2.5 rounded-full" style={{ background: filter.dot }} />
              {filter.label}
            </li>
            <li className="rounded-full bg-paper-deep px-3 py-1.5">{look.grid} strip</li>
          </ul>
          {complete && <EmailStatus email={settings.email} delivery={delivery} onRetry={retry} onResend={resend} />}
          <div className="flex flex-col gap-3">
            <p className="font-mono text-xs font-bold tracking-[0.14em]">DOWNLOAD AS</p>
            <div role="radiogroup" aria-label="Download format" className="grid grid-cols-3 gap-2">
              {formats.map((f) => {
                const on = f.id === format;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setFormat(f.id)}
                    className={`flex flex-col items-start rounded-md border-[1.5px] px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                      on ? "border-ink bg-ink text-cream" : "border-line bg-paper-deep/50 hover:border-ink"
                    }`}
                  >
                    <span className="text-sm font-medium">{f.title}</span>
                    <span className={`font-mono text-[10px] ${on ? "text-cream/70" : "text-muted"}`}>{f.sub}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={download}
              disabled={!strip || busy || (format === "gif" && !gif)}
              className={`${primaryButton} ${primaryDisabled} min-h-[56px] w-full text-[15px] tracking-[0.12em]`}
            >
              <DownloadIcon className="size-5" />
              {busy ? "PREPARING…" : buttonLabel}
            </button>
          </div>
        </section>
      </div>
      <FooterBar
        step={5}
        summaryLabel="YOUR STRIP"
        summary={`${poses} poses · ${look.lookLabel} · ${filter.label}`}
        back={{ label: "↺  Retake a pose", onClick: () => setPicker(true), disabled: !complete }}
        next={{
          label: (
            <>
              START A NEW STRIP <span aria-hidden className="text-lg">→</span>
            </>
          ),
          onClick: startOver,
        }}
      />
      <AnimatePresence>
        {picker && (
          <RetakePicker
            poses={poses}
            filterCss={css}
            onClose={closePicker}
            onPick={(i) => {
              retakePose(i);
              router.push("/booth/capture?from=keep");
            }}
            retakes={retakes}
          />
        )}
      </AnimatePresence>
    </StepSlide>
  );
}

function RetakePicker({
  poses,
  retakes,
  filterCss,
  onPick,
  onClose,
}: {
  poses: number;
  retakes: number[];
  filterCss: string;
  onPick: (pose: number) => void;
  onClose: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const shots = getBooth().shots;

  useEffect(() => {
    panel.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 p-3 sm:items-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="retake-title"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[560px] rounded-md border-[1.5px] border-ink bg-cream p-5 shadow-[5px_5px_0_var(--color-ink)] md:p-6"
      >
        <h2 id="retake-title" className="font-display text-[26px] italic">
          Retake a pose
        </h2>
        <p className="mt-1 text-sm text-muted">Pick the one you&apos;d like to shoot again. Each pose can be retaken 3 times.</p>
        <ul className={`mt-4 grid gap-3 ${poses === 3 ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-4"}`}>
          {Array.from({ length: poses }, (_, i) => {
            const left = retakesLeft(retakes, i);
            const shot = shots[i];
            return (
              <li key={i}>
                <button
                  type="button"
                  disabled={!canRetake(retakes, i)}
                  onClick={() => onPick(i)}
                  className="group flex w-full flex-col gap-1.5 rounded-md p-1 text-left focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-45"
                >
                  {shot && (
                    // eslint-disable-next-line @next/next/no-img-element -- local data URL
                    <img
                      src={shot.url}
                      alt=""
                      className="aspect-[4/3] w-full rounded-xs object-cover transition-transform duration-150 group-enabled:group-hover:-translate-y-0.5"
                      style={{ filter: filterCss }}
                    />
                  )}
                  <span className="text-[13px] font-medium">
                    {i + 1} · {posePrompt(i).prompt}
                  </span>
                  <span className={`font-mono text-[10px] ${left ? "text-muted" : "text-curtain-red"}`}>
                    {left ? `${left} RETAKE${left > 1 ? "S" : ""} LEFT` : "NO RETAKES LEFT"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={onClose} className="mt-4 text-sm font-medium underline underline-offset-4">
          Keep it as it is
        </button>
      </motion.div>
    </motion.div>
  );
}
