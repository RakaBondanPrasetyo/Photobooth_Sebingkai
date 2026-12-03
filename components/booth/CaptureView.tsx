"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { filterOption, frameColorOption, layoutOption, POSES } from "@/lib/booth/options";
import { canRetake, nextPose, retakesLeft } from "@/lib/booth/session";
import { playShutter } from "@/lib/booth/shutter";
import { retakePose, setShot, useBooth } from "@/lib/booth/store";
import { grabFrame, useCamera } from "@/lib/camera/useCamera";
import { FooterBar, StageTop, StepHeader, StepSlide } from "./BoothChrome";
import { BoothInterior } from "./BoothInterior";
import { CameraError } from "./CameraError";
import { useToday } from "./Controls";
import { StripPreview, useFilterCss } from "./StripPreview";
import { useSessionGuard } from "./useSessionGuard";

type Phase = "idle" | "counting" | "captured" | "done";

/** Step 04 · Capture (Figma 21:644): countdown, one flash per shot, the strip fills up on the right. */
export function CaptureView() {
  const router = useRouter();
  const fromKeep = useSearchParams().get("from") === "keep";
  const reduced = useReducedMotion();
  useSessionGuard();
  const { settings, shots, retakes, restored } = useBooth();
  const date = useToday();
  const videoRef = useRef<HTMLVideoElement>(null);
  const camera = useCamera(videoRef);
  // Wait for shots saved before a refresh, so the sequence resumes at the right pose.
  const ready = camera.status === "ready" && restored;
  const { css, defs } = useFilterCss(settings.filter, settings.filterIntensity);

  const poses = layoutOption(settings.layout).poses;
  const pose = nextPose(shots, poses);
  const [phase, setPhase] = useState<Phase>("idle");
  const [count, setCount] = useState<number>(settings.countdown);
  const [flashes, setFlashes] = useState(0);
  const [pickedLast, setLastShot] = useState<number | null>(null);
  const lastShot = pickedLast ?? shots.reduce((last, s, i) => (s ? i : last), -1);

  // The sequence: get ready → count down → flash + capture → next pose.
  useEffect(() => {
    if (!ready) return;
    let t: number | undefined;
    if (phase === "idle") {
      t = window.setTimeout(() => {
        if (pose === -1) setPhase("done");
        else {
          setCount(settings.countdown);
          setPhase("counting");
        }
      }, pose === -1 ? 0 : 1400);
    } else if (phase === "counting") {
      t = window.setTimeout(() => {
        if (count > 1) {
          setCount(count - 1);
          return;
        }
        const video = videoRef.current;
        if (!video || pose === -1) return;
        const canvas = grabFrame(video);
        setShot(pose, { canvas, url: canvas.toDataURL("image/jpeg", 0.9) });
        setLastShot(pose);
        if (settings.shutterSound) playShutter();
        if (!reduced) setFlashes((f) => f + 1);
        setPhase("captured");
      }, 1000);
    } else if (phase === "captured") {
      t = window.setTimeout(() => setPhase("idle"), 1100);
    } else if (phase === "done") {
      // Next.js keeps this page mounted while hidden: coming back for a retake finds "done" with an empty pose.
      if (pose !== -1) t = window.setTimeout(() => setPhase("idle"), 0);
      else if (fromKeep) t = window.setTimeout(() => router.push("/booth/keep"), 900);
    }
    return () => window.clearTimeout(t);
  }, [ready, phase, count, pose, settings.countdown, settings.shutterSound, reduced, fromKeep, router]);

  const done = phase === "done" && pose === -1;
  const retakeTarget = lastShot >= 0 && shots[lastShot] ? lastShot : -1;
  const canRetakeNow = retakeTarget >= 0 && canRetake(retakes, retakeTarget) && phase !== "captured";

  function retake() {
    if (!canRetakeNow) return;
    retakePose(retakeTarget);
    setPhase("idle");
  }

  const color = frameColorOption(settings.frameColor);
  const filter = filterOption(settings.filter);
  const prompt = pose >= 0 ? POSES[pose] : null;
  const filled = shots.slice(0, poses).filter(Boolean).length;

  return (
    <StepSlide step={4}>
      {defs}
      <AnimatePresence>
        {flashes > 0 && (
          <motion.div
            key={flashes}
            aria-hidden
            className="pointer-events-none fixed inset-0 z-[60] bg-flash"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.92, 0] }}
            transition={{ duration: 0.26, times: [0, 0.25, 1], ease: "easeOut" }}
          />
        )}
      </AnimatePresence>
      <StepHeader
        eyebrow="STEP 04 OF 05"
        title="Capture Your"
        accent="Memories."
        hint={
          <>
            don&apos;t blink
            <br />
            on the flash!&nbsp;&nbsp;↘
          </>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_200px] lg:gap-6">
        <BoothInterior
          videoRef={videoRef}
          videoFilter={css}
          showVideo={camera.status === "ready"}
          className="aspect-[3/4] sm:aspect-[4/3] lg:aspect-auto lg:h-[580px]"
          top={
            <StageTop
              left={done ? `DONE · ${poses} / ${poses}` : `REC · POSE ${Math.max(pose, 0) + 1} / ${poses}`}
              dot={done ? "bg-step-sage" : "animate-pulse bg-curtain-red"}
              right={`${filter.label.toUpperCase()} · ${color.label.toUpperCase()} · ${layoutOption(settings.layout).grid.replace(/ /g, "")}`}
            />
          }
          bottom={
            <div className="flex items-center justify-center gap-2 font-mono text-[10px] tracking-[0.16em] text-on-dark">
              SHOTS
              <ol className="flex gap-1.5">
                {Array.from({ length: poses }, (_, i) => {
                  const has = !!shots[i];
                  const now = i === pose && !done;
                  return (
                    <li
                      key={i}
                      className={`grid size-5 place-items-center rounded-full text-[9px] font-bold ${
                        has
                          ? "bg-step-mustard text-ink"
                          : now
                            ? "border-2 border-step-terracotta bg-step-terracotta/30 text-cream"
                            : "border border-on-dark/60 text-on-dark/80"
                      }`}
                      aria-label={`Pose ${i + 1}${has ? " taken" : now ? " now" : ""}`}
                    >
                      {has ? "✓" : i + 1}
                    </li>
                  );
                })}
              </ol>
            </div>
          }
        >
          {camera.status === "error" && camera.error ? (
            <CameraError kind={camera.error} onRetry={camera.retry} />
          ) : (
            <div className="flex flex-col items-center text-center" aria-live="assertive">
              <div className="grid aspect-square w-[clamp(120px,34vw,210px)] place-items-center rounded-full border-4 border-step-terracotta">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={!ready ? "wait" : phase === "counting" ? `n${count}` : phase}
                    initial={{ opacity: 0, scale: 1.35 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="font-display leading-none text-cream italic [text-shadow:0_2px_12px_rgb(0_0_0/0.5)]"
                    style={{ fontSize: phase === "counting" ? "clamp(84px,24vw,150px)" : "clamp(36px,9vw,56px)" }}
                  >
                    {!ready ? "…" : phase === "counting" ? count : phase === "captured" ? "✓" : done ? "★" : "ready?"}
                  </motion.span>
                </AnimatePresence>
              </div>
              <p className="mt-4 font-display text-[22px] leading-tight text-cream italic [text-shadow:0_1px_8px_rgb(0_0_0/0.6)] md:text-[28px]">
                {!ready
                  ? "Waking up the camera…"
                  : done
                    ? "That's a wrap!"
                    : phase === "captured"
                      ? "Got it!"
                      : phase === "counting"
                        ? `Now: ${prompt?.prompt.toLowerCase()}`
                        : `Up next: ${prompt?.prompt.toLowerCase()}`}
              </p>
              <p className="mt-2 font-mono text-[10px] tracking-[0.16em] text-on-dark/80">
                {done
                  ? fromKeep
                    ? "TAKING YOU BACK TO YOUR STRIP"
                    : "YOUR STRIP IS READY TO DEVELOP"
                  : phase === "counting"
                    ? "HOLD STILL WHEN IT HITS 1"
                    : "GET IN THE OVAL — HERE WE GO"}
              </p>
            </div>
          )}
        </BoothInterior>

        {/* Strip rail (23:855) */}
        <aside className="flex flex-col items-center gap-4 rounded-md border-[1.5px] border-(--color-dashed) bg-cream px-4 py-[18px] shadow-[3px_3px_0_var(--color-ink)] lg:gap-[18px]">
          <div className="flex w-full items-baseline justify-between">
            <p className="font-mono text-xs font-bold tracking-[0.14em]">YOUR STRIP</p>
            <p className="font-display text-[15px] text-muted italic">
              {filled} / {poses}
            </p>
          </div>
          <StripPreview
            variant="rail"
            layout={settings.layout}
            frameColor={settings.frameColor}
            caption={settings.caption}
            date={date}
            filterCss={css}
            shots={shots.map((s) => s?.url ?? null)}
            activeIndex={done ? -1 : pose}
            className={settings.layout === "2x2" ? "w-[150px] lg:w-full" : "w-[110px] lg:w-[128px]"}
          />
          {!done && pose >= 0 && (
            <div className="w-full">
              {pose + 1 < poses && (
                <p className="text-sm font-medium">
                  Next: {pose + 2} · {POSES[pose + 1].prompt}
                </p>
              )}
              {pose + 2 < poses && (
                <p className="text-[13px] text-muted">
                  Then: {pose + 3} · {POSES[pose + 2].prompt}
                </p>
              )}
            </div>
          )}
        </aside>
      </div>
      <FooterBar
        step={4}
        summaryLabel="NOW SHOOTING"
        summary={done ? `All ${poses} poses · ready to develop` : `Pose ${Math.max(pose, 0) + 1} of ${poses} · ${prompt?.short ?? ""}`}
        back={{
          label:
            retakeTarget >= 0 && !canRetake(retakes, retakeTarget)
              ? `No retakes left for pose ${retakeTarget + 1}`
              : retakeTarget >= 0
                ? `↺  Retake pose ${retakeTarget + 1} (${retakesLeft(retakes, retakeTarget)} left)`
                : "↺  Retake pose",
          onClick: retake,
          disabled: !canRetakeNow,
        }}
        next={{
          label: (
            <>
              SEE MY STRIP <span aria-hidden className="text-lg">→</span>
            </>
          ),
          onClick: () => router.push("/booth/keep"),
          disabled: !done,
        }}
      />
    </StepSlide>
  );
}
