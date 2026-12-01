import { Eyebrow } from "@/components/ui/Button";
import { Ticker } from "@/components/ui/Ticker";
import { FrameLibrary } from "./FrameLibrary";

/** Frame Library page body (Figma C2 35:4). The detail route renders its lightbox on top. */
export function FramesView({ children }: { children?: React.ReactNode }) {
  return (
    <>
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 pt-12 pb-16 md:px-[72px] md:pt-[45px]">
        <header className="mb-10 flex flex-wrap items-end justify-between gap-6 md:mb-[50px]">
          <div className="flex max-w-[620px] flex-col gap-4">
            <Eyebrow>THE FRAME LIBRARY</Eyebrow>
            <h1 className="font-display text-[clamp(40px,4.2vw,60px)] leading-[1.05] tracking-[-0.02em]">
              Every Frame, <em className="text-curtain-red">One Wall.</em>
            </h1>
            <p className="max-w-[520px] text-base leading-[26px] text-muted">
              Six free colors for every booth, plus a growing collection of premium frames designed by the photo/booth
              studio. Tap any frame to see it up close.
            </p>
          </div>
          <p className="hidden font-display text-[22px] leading-7 text-curtain-red italic md:block">
            tap any frame
            <br />
            to see it up close&nbsp;&nbsp;↓
          </p>
        </header>
        <FrameLibrary />
      </main>
      <Ticker />
      {children}
    </>
  );
}
