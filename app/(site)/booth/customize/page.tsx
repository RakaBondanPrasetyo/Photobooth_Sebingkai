import type { Metadata } from "next";
import { CustomizeView } from "@/components/booth/CustomizeView";

export const metadata: Metadata = { title: "Customize · photo/booth" };

export default function CustomizePage() {
  return <CustomizeView />;
}
