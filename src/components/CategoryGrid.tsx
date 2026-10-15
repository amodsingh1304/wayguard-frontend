import Link from "next/link";
import type { Category } from "@/lib/types";

export function CategoryGrid({ categories }: { categories: Category[] }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4">
      {categories.map((cat) => (
        <Link
          key={cat.type}
          href={`/search?type=${encodeURIComponent(cat.type)}`}
          className="rounded-xl border border-blue-100 bg-white/95 p-5 text-center font-bold text-blue-600 shadow-sm transition hover:-translate-y-1 hover:bg-gradient-to-br hover:from-blue-600 hover:to-blue-500 hover:text-white hover:shadow-lg hover:shadow-blue-600/25"
        >
          {cat.name}
        </Link>
      ))}
    </div>
  );
}
