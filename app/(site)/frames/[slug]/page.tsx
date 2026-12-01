import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FrameLightbox } from "@/components/site/FrameLightbox";
import { FramesView } from "@/components/site/FramesView";
import { FRAMES, frameBySlug, frameNeighbours } from "@/lib/frames/catalog";

type Params = PageProps<"/frames/[slug]">["params"];

export function generateStaticParams() {
  return FRAMES.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata(props: PageProps<"/frames/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  return { title: `${frameBySlug(slug)?.name ?? "Frame"} · photo/booth` };
}

/**
 * Frame Detail (Figma C3 73:5203): the library with the lightbox on top.
 * The library is the instant shell; only the lightbox reads the URL.
 */
export default function FrameDetailPage(props: PageProps<"/frames/[slug]">) {
  return (
    <FramesView>
      <Suspense fallback={null}>
        <Lightbox params={props.params} />
      </Suspense>
    </FramesView>
  );
}

async function Lightbox({ params }: { params: Params }) {
  const { slug } = await params;
  const frame = frameBySlug(slug);
  const nav = frameNeighbours(slug);
  if (!frame || !nav) notFound();
  return <FrameLightbox key={frame.slug} frame={frame} {...nav} />;
}
