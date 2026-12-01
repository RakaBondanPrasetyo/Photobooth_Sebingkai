import Link from "next/link";
import type { ComponentProps } from "react";

/**
 * Primary button from Figma (Button / Primary): curtain red, deep border,
 * hard ink shadow. When pressed it sinks into its shadow.
 */
export const primaryButton =
  "inline-flex items-center justify-center gap-3 rounded-md border-2 border-curtain-deep bg-curtain-red font-semibold text-cream shadow-[var(--shadow-offset)_var(--shadow-offset)_0_var(--color-ink)] transition-[translate,box-shadow] duration-150 ease-[var(--ease-out)] [--shadow-offset:5px] hover:-translate-x-px hover:-translate-y-px active:translate-x-[3px] active:translate-y-[3px] active:[--shadow-offset:2px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink";

/** Disabled look for primary buttons (e.g. "PICK A BOOTH FIRST"). */
export const primaryDisabled =
  "disabled:cursor-not-allowed disabled:border-line disabled:bg-paper-deep disabled:text-muted disabled:shadow-none disabled:translate-0";

/** Secondary button from Figma (Button / Secondary / Back): cream, 2px ink border. */
export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-md border-2 border-ink bg-cream px-6 py-3.5 text-[15px] font-medium text-ink transition-[translate,background-color] duration-150 ease-[var(--ease-out)] hover:-translate-y-px hover:bg-paper active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 disabled:translate-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink";

export function ButtonLink({ className = "", ...props }: ComponentProps<typeof Link>) {
  return <Link className={`${primaryButton} ${className}`} {...props} />;
}

export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={`flex items-center gap-2.5 font-mono text-xs font-bold tracking-[0.14em] text-curtain-red ${className}`}>
      <span aria-hidden className="h-0.5 w-7 bg-curtain-red" />
      {children}
    </p>
  );
}

/** Four-point sparkle (Figma "Sparkle" stars). Decorative. */
export function Sparkle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 34 34" aria-hidden className={className}>
      <path
        d="M17 0c1.4 9.2 7.8 15.6 17 17-9.2 1.4-15.6 7.8-17 17-1.4-9.2-7.8-15.6-17-17C9.2 15.6 15.6 9.2 17 0z"
        fill="currentColor"
      />
    </svg>
  );
}
