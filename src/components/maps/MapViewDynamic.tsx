"use client";

import dynamic from "next/dynamic";
import { ComponentProps, Suspense } from "react";

const MapView = dynamic(() => import("./MapView"), { ssr: false });

type MapViewDynamicProps = ComponentProps<typeof MapView>;

export default function MapViewDynamic(props: MapViewDynamicProps) {
  return (
    <Suspense fallback={<div className="leaflet-container h-[400px] w-full" />}>
      <MapView {...props} />
    </Suspense>
  );
}
