"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMyPlaces, deletePlace } from "@/lib/api";
import { Place } from "@/lib/types";

export default function MyPlacesPage() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchMyPlaces = async () => {
      try {
        const response = await getMyPlaces();
        setPlaces(response.data);
      } catch {
        setError("Failed to load your places");
      } finally {
        setLoading(false);
      }
    };
    fetchMyPlaces();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this place?")) return;
    try {
      await deletePlace(id);
      setPlaces(places.filter((p) => p.id !== id));
    } catch {
      setError("Failed to delete place");
    }
  };

  if (loading) return <p className="text-slate-600">Loading your places...</p>;

  return (
    <div className="rounded-2xl border border-white/80 bg-white/90 p-6 shadow-lg shadow-blue-600/5 backdrop-blur md:p-8">
      <h1 className="mb-6 text-3xl font-extrabold tracking-tight">My Places</h1>
      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700">{error}</p>}

      {places.length === 0 ? (
        <p className="text-slate-600">
          You have not added any places yet.{" "}
          <Link href="/add" className="font-semibold text-blue-600 hover:underline">
            Add your first place
          </Link>
          .
        </p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
          {places.map((place) => (
            <div
              key={place.id}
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
              {place.postalCode && (
                <p className="text-sm text-slate-600">
                  <strong>Pin Code:</strong> {place.postalCode}
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href={`/place/${place.id}`}
                  className="rounded-lg border-2 border-blue-600 bg-white px-3 py-1.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-50"
                >
                  View
                </Link>
                <Link
                  href={`/edit/${place.id}`}
                  className="rounded-lg bg-gradient-to-br from-blue-600 to-blue-500 px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:shadow-md"
                >
                  Edit
                </Link>
                <button
                  onClick={() => handleDelete(place.id)}
                  className="rounded-lg bg-gradient-to-br from-red-600 to-red-500 px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:shadow-md"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
