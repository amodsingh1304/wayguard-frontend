"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { getPlace, getRoute } from "@/lib/api";
import { Place, Coordinates, RouteResponse } from "@/lib/types";
import MapViewDynamic from "@/components/maps/MapViewDynamic";

const PROFILES = [
  { key: "driving", label: "Driving" },
  { key: "foot", label: "Walking" },
  { key: "bike", label: "Cycling" },
];

export default function PlaceDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [place, setPlace] = useState<Place | null>(null);
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [route, setRoute] = useState<RouteResponse | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [profile, setProfile] = useState<string>("driving");
  const [liveTracking, setLiveTracking] = useState(false);
  const watchIdRef = useRef<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    const fetchPlace = async () => {
      try {
        const response = await getPlace(id);
        setPlace(response.data);
      } catch {
        setError("Failed to load place details");
      } finally {
        setLoading(false);
      }
    };
    fetchPlace();

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        },
        () => {
          setUserLocation(null);
        },
        { enableHighAccuracy: true }
      );
    }

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [id]);

  useEffect(() => {
    const fetchRoute = async () => {
      if (!place || !userLocation || place.latitude == null || place.longitude == null) return;

      setRouteLoading(true);
      try {
        const response = await getRoute(
          userLocation.latitude,
          userLocation.longitude,
          place.latitude,
          place.longitude,
          profile
        );
        setRoute(response.data);
      } catch {
        setError("Failed to load road route");
      } finally {
        setRouteLoading(false);
      }
    };
    fetchRoute();
  }, [place, userLocation, profile]);

  const toggleLiveTracking = () => {
    if (!navigator.geolocation) return;
    if (liveTracking) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setLiveTracking(false);
    } else {
      setLiveTracking(true);
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          setUserLocation({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        },
        () => {
          setError("Live location tracking failed");
        },
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }
      );
    }
  };

  if (loading) return <p className="text-slate-600">Loading...</p>;
  if (error && !place) return <p className="rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700">{error}</p>;
  if (!place) return <p className="text-slate-600">Place not found</p>;

  const hasCoordinates = place.latitude != null && place.longitude != null;

  return (
    <div className="rounded-2xl border border-white/80 bg-white/90 p-6 shadow-lg shadow-blue-600/5 backdrop-blur md:p-8">
      <h1 className="mb-2 text-3xl font-extrabold tracking-tight">{place.name}</h1>
      <span className="mb-4 inline-block rounded-md bg-blue-100 px-2 py-1 text-xs font-bold uppercase tracking-wide text-blue-800">
        {place.type}
      </span>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3">
        <p className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <strong>Address:</strong> {place.address}
        </p>
        {place.postalCode && (
          <p className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <strong>Pin Code:</strong> {place.postalCode}
          </p>
        )}
        {place.city && (
          <p className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <strong>City:</strong> {place.city}
          </p>
        )}
        {place.state && (
          <p className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <strong>State:</strong> {place.state}
          </p>
        )}
        {place.country && (
          <p className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <strong>Country:</strong> {place.country}
          </p>
        )}
        {place.phone && (
          <p className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <strong>Phone:</strong> {place.phone}
          </p>
        )}
        {place.email && (
          <p className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <strong>Email:</strong> {place.email}
          </p>
        )}
        {place.website && (
          <p className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <strong>Website:</strong>{" "}
            <a href={place.website} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
              {place.website}
            </a>
          </p>
        )}
        {place.description && (
          <p className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <strong>Description:</strong> {place.description}
          </p>
        )}
        {place.rating && (
          <p className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <strong>Rating:</strong> {place.rating}
          </p>
        )}
        {hasCoordinates && (
          <p className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <strong>Coordinates:</strong> {place.latitude!.toFixed(6)}, {place.longitude!.toFixed(6)}
          </p>
        )}
      </div>

      {route && (
        <div className="mt-4 rounded-lg bg-emerald-50 p-4 font-semibold text-emerald-700">
          <strong>Road Distance:</strong> {route.distanceKm.toFixed(2)} km &nbsp;|&nbsp;
          <strong>Estimated Time:</strong> {Math.round(route.durationMinutes)} minutes
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {PROFILES.map((p) => (
          <button
            key={p.key}
            onClick={() => setProfile(p.key)}
            className={`rounded-lg px-4 py-2 font-semibold transition ${
              profile === p.key ? "bg-blue-600 text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-blue-50"
            }`}
          >
            {p.label}
          </button>
        ))}
        <button
          onClick={toggleLiveTracking}
          className={`rounded-lg px-4 py-2 font-semibold transition ${
            liveTracking
              ? "bg-red-600 text-white hover:bg-red-700"
              : "border-2 border-emerald-600 bg-white text-emerald-600 hover:bg-emerald-50"
          }`}
        >
          {liveTracking ? "Stop Live Navigation" : "Start Live Navigation"}
        </button>
      </div>

      {routeLoading && <p className="mt-4 text-slate-600">Calculating road route...</p>}

      {hasCoordinates ? (
        <MapViewDynamic place={place} userLocation={userLocation ?? undefined} route={route ?? undefined} />
      ) : (
        <p className="mt-4 text-slate-600">No map available for this place because coordinates are missing.</p>
      )}

      {route?.instructions && route.instructions.length > 0 && (
        <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between bg-blue-600 px-5 py-3 text-white">
            <h3 className="text-lg font-bold">Turn-by-Turn Navigation</h3>
            <div className="text-sm font-semibold">
              {route.distanceKm.toFixed(2)} km · {Math.round(route.durationMinutes)} min
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {route.instructions.map((instruction, index) => (
              <div key={index} className="flex items-start gap-3 px-5 py-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                  {index + 1}
                </span>
                <p className="text-sm font-medium leading-relaxed text-slate-700">{instruction}</p>
              </div>
            ))}
          </div>
          <div className="flex gap-3 border-t border-slate-100 bg-slate-50 px-5 py-3">
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-700"
            >
              Open in Google Maps
            </a>
            <button
              onClick={toggleLiveTracking}
              className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
                liveTracking
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "border-2 border-blue-600 bg-white text-blue-600 hover:bg-blue-50"
              }`}
            >
              {liveTracking ? "Stop Live Navigation" : "Start Live Navigation"}
            </button>
          </div>
        </div>
      )}

      {place.extraDetails && Object.keys(place.extraDetails).length > 0 && (
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
          <h3 className="mb-3 text-lg font-bold text-blue-600">Category Specific Details</h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3">
            {Object.entries(place.extraDetails).map(([key, value]) => (
              <p key={key} className="rounded-lg border border-slate-200 bg-white p-3">
                <strong>{key}:</strong> {value}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
