"use client";

import dynamic from "next/dynamic";
import { ComponentProps, Suspense } from "react";

const ClusterMap = dynamic(() => import("./ClusterMap"), { ssr: false });

type ClusterMapDynamicProps = ComponentProps<typeof ClusterMap>;

export default function ClusterMapDynamic(props: ClusterMapDynamicProps) {
  return (
    <Suspense fallback={<div className="leaflet-container h-[calc(100vh-180px)] w-full" />}>
      <ClusterMap {...props} />
    </Suspense>
  );
}
