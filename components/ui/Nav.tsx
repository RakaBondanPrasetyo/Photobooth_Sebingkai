"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/", label: "Home" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/frames", label: "Frames" },
  { href: "/community", label: "Community" },
] as const;

const isCurrent = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

/** Floating nav card from Figma (Nav 3:5). Below md the links fold into a menu (derived). */
export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    // Sits just inside the page frame (owner, 16 Dec 2026: less empty space above it).
    <header className="relative z-30 flex justify-center px-6 pt-4 md:pt-6">
      <nav
        aria-label="Main"
        className="relative flex w-full max-w-[650px] items-center gap-[30px] rounded-md border-[1.5px] border-line bg-cream px-[26px] py-3 shadow-[3px_3px_0_var(--color-ink)]"
      >
        <Link href="/" className="font-display text-[22px] italic leading-none" onClick={() => setOpen(false)}>
          photo/booth
        </Link>

        <ul className="hidden items-center gap-[30px] md:flex">
          {links.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={isCurrent(pathname, href) ? "page" : undefined}
                className="text-sm font-medium text-muted transition-colors duration-200 hover:text-ink aria-[current=page]:text-ink"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-3 md:ml-0">
          <Link
            href="/booth"
            className="rounded bg-curtain-red px-4 py-2 text-xs font-semibold tracking-[0.12em] text-cream transition-transform duration-150 active:translate-y-px"
          >
            START
          </Link>
          <button
            type="button"
            className="grid size-9 place-items-center rounded border-[1.5px] border-line md:hidden"
            aria-expanded={open}
            aria-controls="nav-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="sr-only">Menu</span>
            <svg viewBox="0 0 18 18" className="size-[18px]" aria-hidden>
              {open ? (
                <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              ) : (
                <path d="M3 5h12M3 9h12M3 13h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>

        {open && (
          <ul
            id="nav-menu"
            className="absolute inset-x-0 top-full mt-2 flex flex-col rounded-md border-[1.5px] border-line bg-cream p-2 shadow-[3px_3px_0_var(--color-ink)] md:hidden"
          >
            {links.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={isCurrent(pathname, href) ? "page" : undefined}
                  className="block rounded px-4 py-3 text-sm font-medium text-muted aria-[current=page]:bg-paper aria-[current=page]:text-ink"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </nav>
    </header>
  );
}
