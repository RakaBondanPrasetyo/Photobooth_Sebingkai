import Link from "next/link";
import { ButtonLink, Eyebrow, Sparkle } from "@/components/ui/Button";

/** Homepage intro (Figma "Hero / Intro" 3:13). Server-rendered; the headline rises in with CSS. */
export function HomeIntro() {
  return (
    <section aria-labelledby="hero-title" className="relative flex max-w-[440px] flex-col gap-[22px]">
      <Eyebrow>YOUR ONLINE PHOTOBOOTH</Eyebrow>
      <h1
        id="hero-title"
        className="font-display text-[clamp(44px,4.45vw,64px)] leading-[1.03] tracking-[-0.02em] text-ink"
      >
        <span className="animate-rise block lg:whitespace-nowrap" style={{ ["--i" as string]: 0 }}>
          Your Moments,
        </span>
        <span className="animate-rise relative block w-fit lg:whitespace-nowrap" style={{ ["--i" as string]: 1 }}>
          <span aria-hidden className="absolute inset-x-0 top-[58%] h-[33%] rounded-xs bg-step-mustard/60" />
          <em className="relative">One Frame</em>
        </span>
        <span className="animate-rise block lg:whitespace-nowrap" style={{ ["--i" as string]: 2 }}>
          at a Time.
        </span>
      </h1>
      <p className="max-w-[350px] text-base leading-[26px] text-muted">
        Strike a pose, catch the flash, and walk away with a strip worth keeping. Made for friends, couples, and hearts
        that live far apart.
      </p>
      <div className="flex flex-wrap items-center gap-6 pt-1.5">
        <ButtonLink href="/booth" className="px-8 py-[18px] text-base tracking-[0.14em]">
          START <span aria-hidden className="text-lg">→</span>
        </ButtonLink>
        <Link href="/how-it-works" className="text-[15px] font-medium underline-offset-4 hover:underline">
          How does it work?
        </Link>
      </div>
      <p className="max-w-[350px] font-mono text-[11px] leading-[17px] text-muted">
        No sign-up needed. Share your strip only if you want to.
      </p>
      <Sparkle className="absolute -right-2 -bottom-16 hidden size-[22px] text-step-terracotta lg:block" />
    </section>
  );
}

export function HomeAnnotation() {
  return (
    <p className="mt-8 font-hand text-2xl leading-6 font-bold text-curtain-red lg:mt-12 lg:ml-5">
      the screen shows real
      <br />
      strips from our community&nbsp;&nbsp;
      <span aria-hidden className="max-lg:hidden">→</span>
      <span aria-hidden className="lg:hidden">↑</span>
    </p>
  );
}
