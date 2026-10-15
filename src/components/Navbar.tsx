/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { API_ORIGIN } from "@/lib/config";

export function Navbar() {
  const { isLoggedIn, logout } = useAuth();
  const router = useRouter();
  const [logoZoomed, setLogoZoomed] = useState(false);

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  return (
    <>
      <nav className="sticky top-0 z-50 border-b border-blue-100/80 bg-white/90 px-4 py-4 shadow-sm shadow-blue-600/5 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <img
              src={`${API_ORIGIN}/logo.jpg`}
              alt="WayGuard"
              onClick={() => setLogoZoomed(true)}
              className="h-16 w-auto cursor-zoom-in rounded-lg"
            />
            <Link
              href="/"
              className="bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent transition hover:brightness-110"
            >
              WayGuard
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <NavLink href="/">Home</NavLink>
            <NavLink href="/map">Map</NavLink>
            <NavLink href="/nearest">Nearest</NavLink>
            <NavLink href="/search">Search</NavLink>
            {isLoggedIn ? (
              <>
                <NavLink href="/add">Add Place</NavLink>
                <NavLink href="/my-places">My Places</NavLink>
                <button
                  onClick={handleLogout}
                  className="ml-2 rounded-lg border-2 border-blue-600 px-4 py-2 font-semibold text-blue-600 transition hover:bg-blue-50"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <NavLink href="/login">Login</NavLink>
                <NavLink href="/register">Register</NavLink>
              </>
            )}
          </div>
        </div>
      </nav>
      {logoZoomed && (
        <div
          className="fixed inset-0 z-[1000] flex animate-fadeIn cursor-zoom-out items-center justify-center bg-slate-900/85"
          onClick={() => setLogoZoomed(false)}
        >
          <img
            src={`${API_ORIGIN}/logo.jpg`}
            alt="WayGuard"
            className="max-h-[85vh] max-w-[90vw] animate-zoomIn rounded-2xl shadow-2xl"
          />
        </div>
      )}
    </>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-lg px-4 py-2 font-semibold text-slate-600 transition hover:bg-blue-50 hover:text-blue-600"
    >
      {children}
    </Link>
  );
}
