import type { Metadata } from "next";
import { FramesView } from "@/components/site/FramesView";

export const metadata: Metadata = { title: "Frames · photo/booth" };

export default function FramesPage() {
  return <FramesView />;
}
