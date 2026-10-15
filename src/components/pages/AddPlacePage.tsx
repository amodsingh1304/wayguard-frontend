"use client";

import { useEffect, useState } from "react";
import { createPlace, getErrorMessage } from "@/lib/api";
import { Category } from "@/lib/types";
import { useCategories } from "@/hooks/useCategories";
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

const initialForm: FormState = {
  name: "",
  type: "",
  address: "",
  postalCode: "",
  city: "",
  state: "",
  country: "",
  latitude: "",
  longitude: "",
  phone: "",
  email: "",
  website: "",
  description: "",
};

export default function AddPlacePage() {
  const { categories, loading, error: categoriesError } = useCategories();
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [form, setForm] = useState<FormState>(initialForm);
  const [showCoords, setShowCoords] = useState(false);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lon: number }>({ lat: 28.6139, lon: 77.209 });
  const [warning, setWarning] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setMapCenter({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        },
        () => {}
      );
    }
  }, []);

  const selectCategory = (category: Category) => {
    setSelectedCategory(category);
    setForm((prev) => ({ ...prev, type: category.type }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setWarning("");
    try {
      const payload: Record<string, unknown> = { ...form };
      if (form.latitude !== "") payload.latitude = parseFloat(form.latitude);
      if (form.longitude !== "") payload.longitude = parseFloat(form.longitude);

      const response = await createPlace(payload);
      const saved = response.data;
      setMessage(`Place created successfully with ID: ${saved.id}`);

      if (saved.latitude == null || saved.longitude == null) {
        setWarning(
          "This place was saved without coordinates. It will not appear in Find Nearest unless you edit it with a clearer address or add latitude/longitude."
        );
      }

      setForm({
        ...initialForm,
        type: selectedCategory ? selectedCategory.type : "",
      });
      setShowCoords(false);
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Failed to create place"));
    }
  };

  if (loading) return <p className="text-slate-600">Loading categories...</p>;

  if (!selectedCategory) {
    return (
      <div className="rounded-2xl border border-white/80 bg-white/90 p-6 shadow-lg shadow-blue-600/5 backdrop-blur md:p-8">
        <h1 className="mb-4 text-3xl font-extrabold tracking-tight">Add a New Place</h1>
        <p className="text-slate-600">Select a category to continue:</p>
        {categoriesError && (
          <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700">{categoriesError}</p>
        )}
        <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4">
          {categories.map((cat) => (
            <button
              key={cat.type}
              onClick={() => selectCategory(cat)}
              className="rounded-xl border border-blue-100 bg-white/95 p-5 text-center font-bold text-blue-600 shadow-sm transition hover:-translate-y-1 hover:bg-gradient-to-br hover:from-blue-600 hover:to-blue-500 hover:text-white hover:shadow-lg hover:shadow-blue-600/25"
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
      <h1 className="mb-4 text-3xl font-extrabold tracking-tight">Add a New {selectedCategory.name}</h1>
      {message && <p className="mb-4 rounded-lg bg-emerald-50 px-4 py-2 font-semibold text-emerald-700">{message}</p>}
      {warning && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700">{warning}</p>}
      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700">{error}</p>}

      <button
        type="button"
        onClick={() => setSelectedCategory(null)}
        className="mb-6 rounded-lg border-2 border-blue-600 bg-white px-4 py-2 font-semibold text-blue-600 transition hover:bg-blue-50"
      >
        Change Category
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
            {showCoords ? "Hide Map Picker" : "Pin Exact Location on Map"}
          </button>
        </div>

        {showCoords && (
          <>
            <MapPickerDynamic
              initialPosition={mapCenter}
              onSelect={(lat, lon) => setForm((prev) => ({ ...prev, latitude: lat.toString(), longitude: lon.toString() }))}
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
          className="rounded-xl bg-gradient-to-br from-blue-600 to-blue-500 px-6 py-3 font-semibold text-white shadow-md transition hover:shadow-lg"
        >
          Create {selectedCategory.name}
        </button>
      </form>
    </div>
  );
}
