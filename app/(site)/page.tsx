import { HomeAnnotation, HomeIntro } from "@/components/site/HomeIntro";
import { HomeStage } from "@/components/site/HomeStage";
import { Ticker } from "@/components/ui/Ticker";
import { getWallItems } from "@/lib/wall/source";

export default async function HomePage() {
  const items = await getWallItems();
  return (
    <>
      <main className="flex flex-1 flex-col justify-center">
        <HomeStage items={items} intro={<HomeIntro />} annotation={<HomeAnnotation />} />
      </main>
      <Ticker />
    </>
  );
}
