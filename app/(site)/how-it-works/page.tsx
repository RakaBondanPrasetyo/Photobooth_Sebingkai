import type { Metadata } from "next";
import { Eyebrow, Sparkle } from "@/components/ui/Button";
import { JourneyStage } from "@/components/site/JourneyStage";

export const metadata: Metadata = { title: "How it works · photo/booth" };

/** Journey / How it works (Figma 4:3). */
export default function HowItWorksPage() {
  return (
    <main className="flex-1 pb-6">
      <header className="relative mx-auto flex max-w-[1440px] flex-col gap-4 px-6 pt-12 pb-8 md:px-[72px] md:pt-[50px]">
        <Eyebrow>STEP INTO PHOTOBOOTH</Eyebrow>
        <h1 className="max-w-[560px] font-display text-[clamp(38px,3.6vw,52px)] leading-[1.08] tracking-[-0.02em]">
          Five steps from curtain to keepsake.
        </h1>
        <p className="max-w-[400px] text-base leading-[26px] text-muted">
          Follow the road. Each stop shows what happens next, and you can hover any number to peek inside.
        </p>
        <p className="font-hand text-2xl leading-6 font-bold text-curtain-red md:absolute md:top-[94px] md:left-[66.6%]">
          hover a number
          <br />
          (tap on mobile)
        </p>
        <Sparkle className="absolute top-5 right-[8%] hidden size-[30px] text-step-blue md:block" />
      </header>
      <JourneyStage />
    </main>
  );
}
