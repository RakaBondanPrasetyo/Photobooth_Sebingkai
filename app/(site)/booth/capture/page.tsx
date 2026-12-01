import type { Metadata } from "next";
import { Suspense } from "react";
import { CaptureView } from "@/components/booth/CaptureView";

export const metadata: Metadata = { title: "Capture · photo/booth" };

export default function CapturePage() {
  // CaptureView reads ?from=keep (retake from Keep), so it renders inside Suspense.
  return (
    <Suspense>
      <CaptureView />
    </Suspense>
  );
}
