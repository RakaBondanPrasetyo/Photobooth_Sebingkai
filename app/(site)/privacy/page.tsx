import type { Metadata } from "next";
import Link from "next/link";
import { Eyebrow } from "@/components/ui/Button";
import { Ticker } from "@/components/ui/Ticker";

export const metadata: Metadata = { title: "Privacy · photo/booth" };

/** Short placeholder until the full policy is written in phase 8 (decided 1 Dec 2026, §4.7). */
export default function PrivacyPage() {
  const points = [
    ["Your camera stays yours.", "The camera only runs while you are in the booth or the Filter Lab. The Filter Lab never records anything."],
    ["Your email is only for your strip.", "We use it to send you your strip and nothing else. No newsletters, no sharing."],
    ["Photos don't stay forever.", "Saved strips are kept private and deleted automatically after 30 days."],
    ["The Memory Wall is opt-in.", "Your strip appears there only if you switch it on and our team approves it."],
  ];
  return (
    <>
      <main className="mx-auto w-full max-w-[880px] flex-1 px-5 pt-12 pb-16 md:px-[72px] md:pt-[45px]">
        <Eyebrow>PRIVACY</Eyebrow>
        <h1 className="mt-4 font-display text-[clamp(36px,4.2vw,56px)] leading-[1.05] tracking-[-0.02em]">
          Privacy, <em className="text-curtain-red">in short.</em>
        </h1>
        <p className="mt-4 max-w-[560px] text-base leading-[26px] text-muted">
          The full privacy policy is on its way. Until then, here is what we promise.
        </p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {points.map(([title, body]) => (
            <li key={title} className="rounded-md border-[1.5px] border-(--color-dashed) bg-cream p-5 shadow-[3px_3px_0_var(--color-ink)]">
              <h2 className="font-display text-xl italic">{title}</h2>
              <p className="mt-2 text-sm leading-[22px] text-muted">{body}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 font-mono text-[11px] tracking-[0.1em] text-muted">
          DRAFT · FULL POLICY COMING SOON ·{" "}
          <Link href="/booth" className="text-ink underline underline-offset-2">
            BACK TO THE BOOTH
          </Link>
        </p>
      </main>
      <Ticker />
    </>
  );
}
