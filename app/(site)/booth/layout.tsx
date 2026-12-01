import { Ticker } from "@/components/ui/Ticker";

/** Booth steps 01–05 share the page frame from Figma lane A: content, footer bar, ticker. */
export default function BoothLayout({ children }: LayoutProps<"/booth">) {
  return (
    <>
      <main className="mx-auto w-full max-w-[1440px] flex-1 overflow-x-clip px-5 pt-10 pb-10 md:px-[72px] md:pt-[25px] md:pb-12">
        {children}
      </main>
      <Ticker />
    </>
  );
}
