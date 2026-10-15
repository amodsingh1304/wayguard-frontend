import { Suspense } from "react";
import MapPage from "@/components/pages/MapPage";

export default function Page() {
  return (
    <Suspense fallback={<div className="h-[calc(100vh-180px)] w-full animate-pulse rounded-xl bg-slate-100" />}>
      <MapPage />
    </Suspense>
  );
}
