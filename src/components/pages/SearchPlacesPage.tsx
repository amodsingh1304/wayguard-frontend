"use client";

import { useEffect, useState, FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { searchPlaces, getErrorMessage } from "@/lib/api";
import { Place, SearchResult } from "@/lib/types";
import { useCategories } from "@/hooks/useCategories";
import { useAutoImport } from "@/hooks/useAutoImport";

export default function SearchPlacesPage() {
  const searchParams = useSearchParams();
  const importing = useAutoImport();
  const { categories, loading: catLoading, error: categoriesError } = useCategories();
  const [keyword, setKeyword] = useState(searchParams.get("keyword") || "");
  const [pinCode, setPinCode] = useState(searchParams.get("pinCode") || "");
  const [type, setType] = useState(searchParams.get("type") || "");
  const [page, setPage] = useState(0);
  const [results, setResults] = useState<SearchResult<Place> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchResults = async (targetPage: number) => {
    setLoading(true);
    setError("");
    try {
      const response = await searchPlaces(keyword, pinCode, type, targetPage, 10);
      setResults(response.data);
      setPage(targetPage);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to search places"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchResults(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    fetchResults(0);
  };

  const displayError = error || categoriesError;

  if (catLoading) return <p className="text-slate-600">Loading categories...</p>;

  return (
    <div className="rounded-2xl border border-white/80 bg-white/90 p-6 shadow-lg shadow-blue-600/5 backdrop-blur md:p-8">
      <h1 className="mb-6 text-3xl font-extrabold tracking-tight">Search Places</h1>

      <form onSubmit={handleSearch} className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-end">
          <label className="flex flex-[2] flex-col gap-1 font-semibold text-slate-700">
            Search anything
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Name, address, city, or pin code"
              className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1 font-semibold text-slate-700">
            Pin Code
            <input
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value)}
              placeholder="e.g. 201301"
              className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1 font-semibold text-slate-700">
            Category
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
            >
              <option value="">All</option>
              {categories.map((cat) => (
                <option key={cat.type} value={cat.type}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-br from-blue-600 to-blue-500 px-6 py-2.5 font-semibold text-white shadow-md transition hover:shadow-lg"
          >
            Search
          </button>
        </div>
      </form>

      {importing && (
        <p className="mt-4 rounded-lg bg-blue-50 px-4 py-2 font-semibold text-blue-700">
          Finding real places nearby... please wait
        </p>
      )}
      {loading && <p className="mt-4 text-slate-600">Loading...</p>}
      {displayError && (
        <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700">{displayError}</p>
      )}

      {results && (
        <>
          <p className="mt-6 font-semibold text-slate-700">
            <strong>Total:</strong> {results.page.totalElements}
          </p>
          <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
            {results.content.map((place) => (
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
                {place.postalCode && (
                  <p className="text-sm text-slate-700">
                    <strong>Pin Code:</strong> {place.postalCode}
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

          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              disabled={results.page.number === 0}
              onClick={() => fetchResults(page - 1)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold transition hover:border-blue-600 hover:bg-blue-50 disabled:opacity-50"
            >
              Previous
            </button>
            <span className="font-semibold text-slate-700">
              Page {results.page.number + 1} of {results.page.totalPages}
            </span>
            <button
              disabled={results.page.number >= results.page.totalPages - 1}
              onClick={() => fetchResults(page + 1)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold transition hover:border-blue-600 hover:bg-blue-50 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
