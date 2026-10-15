import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-md rounded-2xl border border-white/80 bg-white/90 p-8 text-center shadow-lg shadow-blue-600/5 backdrop-blur">
        <h1 className="mb-2 bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-6xl font-extrabold text-transparent">
          404
        </h1>
        <p className="mb-6 text-slate-600">The page you are looking for does not exist.</p>
        <Link
          href="/"
          className="inline-block rounded-xl bg-gradient-to-br from-blue-600 to-blue-500 px-6 py-3 font-semibold text-white shadow-md transition hover:shadow-lg"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
