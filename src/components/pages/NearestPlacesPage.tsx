"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { findNearest, getPinCode } from "@/lib/api";
import { Category, Coordinates, Place } from "@/lib/types";
import { useCategories } from "@/hooks/useCategories";

export default function NearestPlacesPage() {
  const { categories, loading: catLoading, error: categoriesError } = useCategories();
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [pinCode, setPinCode] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [detecting, setDetecting] = useState(true);
  const [error, setError] = useState("");

  const fetchPinCode = async (latitude: number, longitude: number) => {
    try {
      const response = await getPinCode(latitude, longitude);
      setPinCode(response.data.pinCode);
    } catch {
      setPinCode("");
    }
  };

  const requestBrowserLocation = () => {
    setDetecting(true);
    setError("");

    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
      setDetecting(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setLocation(coords);
        setDetecting(false);
        await fetchPinCode(coords.latitude, coords.longitude);
      },
      () => {
        setDetecting(false);
        setError("Unable to retrieve your location. Please allow location access in your browser and reload this page.");
      }
    );
  };

  const selectCategory = async (category: Category) => {
    setSelectedCategory(category);
    setError("");

    if (location) {
      await fetchNearest(location.latitude, location.longitude, category.type);
    } else {
      setError("Location not available. Please allow location access.");
    }
  };

  const fetchNearest = async (latitude: number, longitude: number, type: string) => {
    setLoading(true);
    setPlaces([]);
    setError("");
    try {
      const response = await findNearest({
        latitude,
        longitude,
        radiusInKm: 50,
        limit: 100,
        type,
        pinCode: pinCode || undefined,
      });
      setPlaces(response.data);
    } catch {
      setError("Failed to fetch nearest places");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    requestBrowserLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const displayError = error || categoriesError;

  if (catLoading) return <p className="text-slate-600">Loading categories...</p>;

  if (!selectedCategory) {
    return (
      <div className="rounded-2xl border border-white/80 bg-white/90 p-6 shadow-lg shadow-blue-600/5 backdrop-blur md:p-8">
        <h1 className="mb-4 text-3xl font-extrabold tracking-tight">Find Nearest</h1>
        <p className="text-slate-600">
          Your location is being detected automatically. Then select a category to see nearby places.
        </p>

        {detecting && <p className="mt-4 font-semibold text-blue-600">Detecting your location...</p>}

        {!detecting && location && (
          <p className="mt-4 text-slate-700">
            <strong>Your Location:</strong> {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
            {pinCode && <> | <strong>Pin Code:</strong> {pinCode}</>}
          </p>
        )}

        {displayError && (
          <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700">{displayError}</p>
        )}

        <p className="mt-8 font-semibold text-slate-700">Select a category:</p>
        <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4">
          {categories.map((cat) => (
            <button
              key={cat.type}
              onClick={() => selectCategory(cat)}
              disabled={!location}
              className="rounded-xl border border-blue-100 bg-white/95 p-5 text-center font-bold text-blue-600 shadow-sm transition hover:-translate-y-1 hover:bg-gradient-to-br hover:from-blue-600 hover:to-blue-500 hover:text-white hover:shadow-lg hover:shadow-blue-600/25 disabled:opacity-50"
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/80 bg-white/90 p-6 shadow-lg shadow-blue-600/5 backdrop-blur md:p-8">
      <h1 className="mb-4 text-3xl font-extrabold tracking-tight">Nearest {selectedCategory.name} Places</h1>
      {location && (
        <p className="text-slate-700">
          <strong>Your Location:</strong> {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
          {pinCode && <> | <strong>Pin Code:</strong> {pinCode}</>}
        </p>
      )}

      <button
        type="button"
        onClick={() => {
          setSelectedCategory(null);
          setPlaces([]);
          setError("");
        }}
        className="mt-4 rounded-lg border-2 border-blue-600 bg-white px-4 py-2 font-semibold text-blue-600 transition hover:bg-blue-50"
      >
        Change Category
      </button>

      {loading && <p className="mt-4 text-slate-600">Finding places...</p>}
      {displayError && (
        <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700">{displayError}</p>
      )}

      <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
        {places.length === 0 && !loading ? (
          <p className="text-slate-600">
            No nearby {selectedCategory.name.toLowerCase()} places found. Try adding more places.
          </p>
        ) : null}
        {places.map((place) => (
          <Link
            key={place.id}
            href={`/place/${place.id}`}
            className="rounded-xl border border-slate-200 bg-white/95 p-5 shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-600/10"
          >
            <h3 className="mb-2 text-lg font-bold text-blue-600">{place.name}</h3>
            <span className="mb-3 inline-block rounded-md bg-blue-100 px-2 py-1 text-xs font-bold uppercase tracking-wide text-blue-800">
              {place.type}
            </span>
            <p className="text-slate-600">
              {place.address}
              {place.city ? `, ${place.city}` : ""}
            </p>
            {place.distanceInKm != null ? (
              <p className="text-sm text-slate-700">
                <strong>Distance:</strong> {place.distanceInKm.toFixed(2)} km
              </p>
            ) : (
              <p className="text-sm text-slate-700">
                <strong>Pin Code Match:</strong> {place.postalCode}
              </p>
            )}
            {place.phone && (
              <p className="text-sm text-slate-700">
                <strong>Phone:</strong> {place.phone}
              </p>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
