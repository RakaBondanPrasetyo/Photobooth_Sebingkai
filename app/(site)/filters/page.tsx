import type { Metadata } from "next";
import { FilterLabView } from "@/components/booth/FilterLabView";
import { Ticker } from "@/components/ui/Ticker";

export const metadata: Metadata = { title: "Filter Lab · photo/booth" };

export default function FiltersPage() {
  return (
    <>
      <main className="mx-auto w-full max-w-[1440px] flex-1 overflow-x-clip px-5 pt-10 pb-10 md:px-[72px] md:pt-[25px] md:pb-12">
        <FilterLabView />
      </main>
      <Ticker />
    </>
  );
}
