"use client";

import dynamic from "next/dynamic";
import { ComponentProps, Suspense } from "react";

const MapPicker = dynamic(() => import("./MapPicker"), { ssr: false });

type MapPickerDynamicProps = ComponentProps<typeof MapPicker>;

export default function MapPickerDynamic(props: MapPickerDynamicProps) {
  return (
    <Suspense fallback={<div className="leaflet-container h-[300px] w-full" />}>
      <MapPicker {...props} />
    </Suspense>
  );
}
