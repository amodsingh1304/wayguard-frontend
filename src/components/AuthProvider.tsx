"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  ReactNode,
} from "react";
import { User } from "@/lib/types";
import { AUTH_STORAGE_KEY } from "@/lib/config";

interface AuthContextValue {
  user: User | null;
  isLoggedIn: boolean;
  login: (user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

let cachedUser: User | null = null;
let lastStored: string | null = null;

function readUser(): User | null {
  if (typeof window === "undefined") return cachedUser;
  try {
    const stored = localStorage.getItem(AUTH_STORAGE_KEY);
    if (stored === lastStored) return cachedUser;
    lastStored = stored;
    cachedUser = stored ? (JSON.parse(stored) as User) : null;
    return cachedUser;
  } catch {
    lastStored = null;
    cachedUser = null;
    return null;
  }
}

function getSnapshot(): User | null {
  return readUser();
}

function getServerSnapshot(): User | null {
  return cachedUser;
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (e: StorageEvent) => {
    if (e.key === AUTH_STORAGE_KEY) {
      readUser();
      callback();
    }
  };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const user = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isLoggedIn = !!user;

  const login = useCallback((data: User) => {
    if (typeof window === "undefined") return;
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
    readUser();
    window.dispatchEvent(new StorageEvent("storage", { key: AUTH_STORAGE_KEY }));
  }, []);

  const logout = useCallback(() => {
    if (typeof window === "undefined") return;
    localStorage.removeItem(AUTH_STORAGE_KEY);
    readUser();
    window.dispatchEvent(new StorageEvent("storage", { key: AUTH_STORAGE_KEY }));
  }, []);

  const value = useMemo(
    () => ({ user, isLoggedIn, login, logout }),
    [user, isLoggedIn, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
