import type { Metadata } from "next";
import { KeepView } from "@/components/booth/KeepView";

export const metadata: Metadata = { title: "Keep · photo/booth" };

export default function KeepPage() {
  return <KeepView />;
}
