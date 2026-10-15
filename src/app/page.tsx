import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { CategoryGrid } from "@/components/CategoryGrid";
import { getCategoriesServer } from "@/lib/server";

export const metadata: Metadata = {
  title: "Home | WayGuard",
};

async function CategoriesSection() {
  const categories = await getCategoriesServer().catch(() => null);
  if (!categories) {
    return (
      <p className="rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700">
        Failed to load categories
      </p>
    );
  }
  return <CategoryGrid categories={categories} />;
}

function CategoriesSkeleton() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="h-[76px] animate-pulse rounded-xl border border-blue-100 bg-slate-100" />
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <div className="space-y-8">
      <header className="rounded-[20px] bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-500 px-8 py-14 text-center text-white shadow-xl shadow-blue-600/25">
        <h1 className="mb-4 text-4xl font-extrabold tracking-tight md:text-5xl">
          Find Nearby Places with WayGuard
        </h1>
        <div className="flex flex-col justify-center gap-4 sm:flex-row">
          <Link
            href="/nearest"
            className="rounded-xl bg-white px-6 py-3 font-semibold text-blue-600 shadow-md transition hover:shadow-lg"
          >
            Find Nearest
          </Link>
          <Link
            href="/search"
            className="rounded-xl border-2 border-white bg-transparent px-6 py-3 font-semibold text-white transition hover:bg-white/10"
          >
            Search Places
          </Link>
        </div>
      </header>

      <section>
        <h2 className="mb-4 text-2xl font-bold tracking-tight">Browse by Category</h2>
        <Suspense fallback={<CategoriesSkeleton />}>
          <CategoriesSection />
        </Suspense>
      </section>
    </div>
  );
}
