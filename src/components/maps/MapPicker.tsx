"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { searchLocation } from "@/lib/api";
import { defaultMarkerIcon } from "./defaultIcon";

interface MapPickerProps {
  onSelect: (lat: number, lon: number) => void;
  initialPosition?: { lat: number; lon: number };
}

export default function MapPicker({ onSelect, initialPosition }: MapPickerProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onSelectRef = useRef(onSelect);
  const initialPositionRef = useRef(initialPosition);
  const [selected, setSelected] = useState<{ lat: number; lng: number } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState("");

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const center = initialPositionRef.current || { lat: 28.6139, lon: 77.209 };

    mapRef.current = L.map(containerRef.current).setView([center.lat, center.lon], 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(mapRef.current);

    mapRef.current.on("click", (e) => {
      const { lat, lng } = e.latlng;
      setSelected({ lat, lng });

      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      } else {
        markerRef.current = L.marker([lat, lng], { icon: defaultMarkerIcon }).addTo(mapRef.current!);
      }

      onSelectRef.current(lat, lng);
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
  }, []);

  const setMarkerAt = (lat: number, lon: number) => {
    if (!mapRef.current) return;
    mapRef.current.flyTo([lat, lon], 16);
    setSelected({ lat, lng: lon });

    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lon]);
    } else {
      markerRef.current = L.marker([lat, lon], { icon: defaultMarkerIcon }).addTo(mapRef.current);
    }

    onSelectRef.current(lat, lon);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearchLoading(true);
    setSearchError("");
    try {
      const response = await searchLocation(searchQuery);
      const { latitude, longitude } = response.data;
      setMarkerAt(latitude, longitude);
    } catch {
      setSearchError("Location not found. Try a different search.");
    } finally {
      setSearchLoading(false);
    }
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocateError("Geolocation is not supported by your browser");
      return;
    }
    setLocating(true);
    setLocateError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setMarkerAt(lat, lon);
      },
      () => {
        setLocating(false);
        setLocateError("Unable to get your current location. Please allow location access.");
      }
    );
  };

  return (
    <div className="mt-4 space-y-2">
      <p className="text-slate-600">
        Search a place, use your current location, or click on the map to pin the exact location:
      </p>
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          placeholder="Search place or address"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="min-w-[200px] flex-1 rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
        />
        <button
          type="button"
          onClick={handleSearch}
          disabled={searchLoading}
          className="rounded-lg bg-gradient-to-br from-blue-600 to-blue-500 px-5 py-2 font-semibold text-white shadow-md transition hover:shadow-lg disabled:opacity-70"
        >
          {searchLoading ? "Searching..." : "Search"}
        </button>
      </div>
      {searchError && <p className="rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700">{searchError}</p>}
      <button
        type="button"
        onClick={useCurrentLocation}
        disabled={locating}
        className="rounded-lg border-2 border-blue-600 bg-white px-5 py-2 font-semibold text-blue-600 transition hover:bg-blue-50 disabled:opacity-70"
      >
        {locating ? "Getting location..." : "Use My Current Location"}
      </button>
      {locateError && <p className="rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700">{locateError}</p>}
      <div ref={containerRef} className="leaflet-container h-[300px] w-full" />
      {selected && (
        <p className="text-sm">
          <strong>Selected:</strong> {selected.lat.toFixed(6)}, {selected.lng.toFixed(6)}
        </p>
      )}
    </div>
  );
}
