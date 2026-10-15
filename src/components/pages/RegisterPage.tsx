"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { register, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { User } from "@/lib/types";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login: doLogin } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await register(name, email, password);
      const { token } = response.data;
      const user: User = { name, email, token };
      doLogin(user);
      router.push("/add");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Registration failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-white/80 bg-white/90 p-6 shadow-lg shadow-blue-600/5 backdrop-blur md:p-8">
      <h1 className="mb-6 text-3xl font-extrabold tracking-tight">Register</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 font-semibold text-slate-700">
          Name
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
          />
        </label>
        <label className="flex flex-col gap-1 font-semibold text-slate-700">
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
          />
        </label>
        <label className="flex flex-col gap-1 font-semibold text-slate-700">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="rounded-lg border-2 border-slate-200 px-3 py-2 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
          />
        </label>
        {error && <p className="rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-gradient-to-br from-blue-600 to-blue-500 px-6 py-3 font-semibold text-white shadow-md transition hover:shadow-lg disabled:opacity-70"
        >
          {loading ? "Registering..." : "Register"}
        </button>
      </form>
      <p className="mt-4 text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-blue-600 hover:underline">
          Login
        </Link>
      </p>
    </div>
  );
}
