"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-md rounded-2xl border border-white/80 bg-white/90 p-8 text-center shadow-lg shadow-blue-600/5 backdrop-blur">
        <h1 className="mb-2 text-2xl font-extrabold tracking-tight text-red-600">Something went wrong</h1>
        <p className="mb-6 text-slate-600">
          {error.message || "An unexpected error occurred. Please try again."}
        </p>
        <button
          onClick={reset}
          className="rounded-xl bg-gradient-to-br from-blue-600 to-blue-500 px-6 py-3 font-semibold text-white shadow-md transition hover:shadow-lg"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
