"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import { Place, Coordinates, RouteResponse } from "@/lib/types";
import { defaultMarkerIcon } from "./defaultIcon";

interface MapViewProps {
  place: Place;
  userLocation?: Coordinates;
  route?: RouteResponse;
}

export default function MapView({ place, userLocation, route }: MapViewProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const layersRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    mapRef.current = L.map(containerRef.current).setView([place.latitude!, place.longitude!], 14);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(mapRef.current);
    layersRef.current = L.layerGroup().addTo(mapRef.current);

    return () => {
      layersRef.current = null;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapRef.current || !layersRef.current) return;
    const map = mapRef.current;
    const layers = layersRef.current;
    layers.clearLayers();

    const placeMarker = L.marker([place.latitude!, place.longitude!], { icon: defaultMarkerIcon }).addTo(layers);
    const popup = document.createElement("div");
    const title = document.createElement("b");
    title.textContent = place.name;
    popup.appendChild(title);
    popup.appendChild(document.createElement("br"));
    popup.appendChild(document.createTextNode(place.address ?? ""));
    placeMarker.bindPopup(popup);

    const bounds: L.LatLngTuple[] = [[place.latitude!, place.longitude!]];

    if (userLocation) {
      L.marker([userLocation.latitude, userLocation.longitude], { icon: defaultMarkerIcon })
        .addTo(layers)
        .bindPopup("Your location");
      bounds.push([userLocation.latitude, userLocation.longitude]);
    }

    const latLngs = route?.geometry && route.geometry.length > 0
      ? route.geometry.map((coord) => [coord[1], coord[0]] as L.LatLngTuple)
      : null;

    if (latLngs) {
      L.polyline(latLngs, { color: "green", weight: 5 }).addTo(layers);
    } else if (userLocation) {
      L.polyline(
        [
          [userLocation.latitude, userLocation.longitude],
          [place.latitude!, place.longitude!],
        ],
        { color: "blue", dashArray: "5, 10" }
      ).addTo(layers);
    }

    const frame = requestAnimationFrame(() => {
      if (!mapRef.current) return;
      placeMarker.openPopup();
      if (latLngs) {
        map.fitBounds(latLngs);
      } else if (userLocation) {
        map.fitBounds(bounds);
      } else {
        map.setView([place.latitude!, place.longitude!], 14);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [place, userLocation, route]);

  return <div ref={containerRef} className="leaflet-container mt-4 h-[400px] w-full" />;
}
