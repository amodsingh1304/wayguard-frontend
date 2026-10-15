import type { Metadata } from "next";
import { Suspense } from "react";
import PlaceDetailPage from "@/components/pages/PlaceDetailPage";

export const metadata: Metadata = {
  title: "Place Details | WayGuard",
};

export default function PlaceDetail() {
  return (
    <Suspense fallback={<p className="text-slate-600">Loading place details...</p>}>
      <PlaceDetailPage />
    </Suspense>
  );
}
