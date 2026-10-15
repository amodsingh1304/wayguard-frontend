import type { Metadata } from "next";
import { Suspense } from "react";
import SearchPlacesPage from "@/components/pages/SearchPlacesPage";

export const metadata: Metadata = {
  title: "Search Places | WayGuard",
};

export default function SearchPlaces() {
  return (
    <Suspense fallback={<p className="text-slate-600">Loading search...</p>}>
      <SearchPlacesPage />
    </Suspense>
  );
}
