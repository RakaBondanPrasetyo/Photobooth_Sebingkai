import { MusicToggle } from "@/components/site/MusicToggle";
import { Sparkle } from "@/components/ui/Button";
import { Nav } from "@/components/ui/Nav";

/** Shared site chrome from Figma: inset frame border, floating nav, corner sparkle. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative flex min-h-screen flex-1 flex-col">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-2 top-2 bottom-0 rounded border-[1.5px] border-(--color-dashed) md:inset-x-4 md:top-4"
      />
      <Sparkle className="pointer-events-none absolute top-14 right-4 hidden size-[34px] text-step-blue md:block" />
      <Nav />
      {children}
      <MusicToggle />
    </div>
  );
}
