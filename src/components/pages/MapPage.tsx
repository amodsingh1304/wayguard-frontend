"use client";

import ClusterMapDynamic from "@/components/maps/ClusterMapDynamic";
import { useAutoImport } from "@/hooks/useAutoImport";

export default function MapPage() {
  const importing = useAutoImport();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-800">Explore Map</h1>
        <p className="text-slate-600">Pan and zoom to discover nearby places. Tap a category to filter.</p>
      </div>
      {importing && (
        <p className="rounded-lg bg-blue-50 px-4 py-2 font-semibold text-blue-700">
          Finding real places nearby... please wait
        </p>
      )}
      <ClusterMapDynamic />
    </div>
  );
}
