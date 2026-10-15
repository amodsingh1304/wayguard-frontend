import { API_BASE_URL } from "./config";
import type { Category } from "./types";

export async function getCategoriesServer(): Promise<Category[]> {
  const res = await fetch(`${API_BASE_URL}/categories`);
  if (!res.ok) {
    throw new Error(`Failed to load categories (${res.status})`);
  }
  return res.json() as Promise<Category[]>;
}
