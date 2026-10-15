"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getPlace, updatePlace, getErrorMessage } from "@/lib/api";
import MapPickerDynamic from "@/components/maps/MapPickerDynamic";

interface FormState {
  name: string;
  type: string;
  address: string;
  postalCode: string;
  city: string;
  state: string;
  country: string;
  latitude: string;
  longitude: string;
  phone: string;
  email: string;
  website: string;
  description: string;
}

export default function EditPlacePage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const router = useRouter();
  const [form, setForm] = useState<FormState | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [showCoords, setShowCoords] = useState(false);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lon: number }>({ lat: 28.6139, lon: 77.209 });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    const fetchPlace = async () => {
      try {
        const response = await getPlace(id);
        const p = response.data;
        setCategoryName(p.categoryName || p.type);
        setForm({
          name: p.name || "",
          type: p.type || "",
          address: p.address || "",
          postalCode: p.postalCode || "",
          city: p.city || "",
          state: p.state || "",
          country: p.country || "",
          latitude: p.latitude != null ? p.latitude.toString() : "",
          longitude: p.longitude != null ? p.longitude.toString() : "",
          phone: p.phone || "",
          email: p.email || "",
          website: p.website || "",
          description: p.description || "",
        });
        if (p.latitude != null && p.longitude != null) {
          setMapCenter({ lat: p.latitude, lon: p.longitude });
        }
      } catch {
        setError("Failed to load place details");
      }
    };
    fetchPlace();
  }, [id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!form) return;
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setMessage("");
    setError("");
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { ...form };
      if (form.latitude !== "") payload.latitude = parseFloat(form.latitude);
      else payload.latitude = null;
      if (form.longitude !== "") payload.longitude = parseFloat(form.longitude);
      else payload.longitude = null;

      await updatePlace(id, payload);
      setMessage("Place updated successfully");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Failed to update place"));
    } finally {
      setSaving(false);
    }
  };

  if (error && !form) {
    return <p className="rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700">{error}</p>;
  }
  if (!form) return <p className="text-slate-600">Loading...</p>;

  return (
    <div className="rounded-2xl border border-white/80 bg-white/90 p-6 shadow-lg shadow-blue-600/5 backdrop-blur md:p-8">
      <h1 className="mb-4 text-3xl font-extrabold tracking-tight">Edit {categoryName}</h1>
      {message && <p className="mb-4 rounded-lg bg-emerald-50 px-4 py-2 font-semibold text-emerald-700">{message}</p>}
      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700">{error}</p>}

      <button
        type="button"
        onClick={() => router.push("/my-places")}
        className="mb-6 rounded-lg border-2 border-blue-600 bg-white px-4 py-2 font-semibold text-blue-600 transition hover:bg-blue-50"
      >
        Back to My Places
      </button>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 font-semibold text-slate-700">
          Name *
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
          />
        </label>
        <input type="hidden" name="type" value={form.type} />
        <label className="flex flex-col gap-1 font-semibold text-slate-700">
          Address *
          <input
            name="address"
            value={form.address}
            onChange={handleChange}
            required
            className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
          />
        </label>
        <div className="flex flex-col gap-4 md:flex-row">
          <label className="flex flex-1 flex-col gap-1 font-semibold text-slate-700">
            Pin Code
            <input
              name="postalCode"
              value={form.postalCode}
              onChange={handleChange}
              className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1 font-semibold text-slate-700">
            City
            <input
              name="city"
              value={form.city}
              onChange={handleChange}
              className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
            />
          </label>
        </div>
        <div className="flex flex-col gap-4 md:flex-row">
          <label className="flex flex-1 flex-col gap-1 font-semibold text-slate-700">
            State
            <input
              name="state"
              value={form.state}
              onChange={handleChange}
              className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1 font-semibold text-slate-700">
            Country
            <input
              name="country"
              value={form.country}
              onChange={handleChange}
              className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
            />
          </label>
        </div>
        <div className="flex flex-col gap-4 md:flex-row">
          <label className="flex flex-1 flex-col gap-1 font-semibold text-slate-700">
            Phone
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1 font-semibold text-slate-700">
            Email
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
            />
          </label>
        </div>
        <label className="flex flex-col gap-1 font-semibold text-slate-700">
          Website
          <input
            name="website"
            value={form.website}
            onChange={handleChange}
            className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
          />
        </label>
        <label className="flex flex-col gap-1 font-semibold text-slate-700">
          Description
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            className="min-h-[90px] resize-y rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
          />
        </label>

        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setShowCoords(!showCoords)}
            className="rounded-lg border-2 border-blue-600 bg-white px-4 py-2 font-semibold text-blue-600 transition hover:bg-blue-50"
          >
            {showCoords ? "Hide Map Picker" : "Update Exact Location on Map"}
          </button>
        </div>

        {showCoords && (
          <>
            <MapPickerDynamic
              initialPosition={mapCenter}
              onSelect={(lat, lon) => setForm((prev) => (prev ? { ...prev, latitude: lat.toString(), longitude: lon.toString() } : prev))}
            />
            <div className="flex flex-col gap-4 md:flex-row">
              <label className="flex flex-1 flex-col gap-1 font-semibold text-slate-700">
                Latitude
                <input
                  name="latitude"
                  type="number"
                  step="any"
                  value={form.latitude}
                  onChange={handleChange}
                  placeholder="e.g. 28.5903"
                  className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
                />
              </label>
              <label className="flex flex-1 flex-col gap-1 font-semibold text-slate-700">
                Longitude
                <input
                  name="longitude"
                  type="number"
                  step="any"
                  value={form.longitude}
                  onChange={handleChange}
                  placeholder="e.g. 77.3827"
                  className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
                />
              </label>
            </div>
          </>
        )}

        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-gradient-to-br from-blue-600 to-blue-500 px-6 py-3 font-semibold text-white shadow-md transition hover:shadow-lg disabled:opacity-70"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>
    </div>
  );
}
