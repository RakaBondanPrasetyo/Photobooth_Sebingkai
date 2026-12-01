import type { Metadata } from "next";
import { EnterView } from "@/components/booth/EnterView";

export const metadata: Metadata = { title: "Enter the booth · photo/booth" };

export default function EnterPage() {
  return <EnterView />;
}
