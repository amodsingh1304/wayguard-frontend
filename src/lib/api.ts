import axios, { AxiosInstance } from "axios";
import { API_BASE_URL, AUTH_STORAGE_KEY } from "./config";
import type {
  Category,
  Coordinates,
  LivePlace,
  MapPlace,
  NearestRequest,
  PinCodeResponse,
  Place,
  RouteResponse,
  SearchResult,
} from "./types";

const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) {
        const user = JSON.parse(stored) as { token?: string } | null;
        if (user?.token) {
          config.headers.Authorization = `Bearer ${user.token}`;
        }
      }
    } catch {
      // Ignore malformed stored auth data
    }
  }
  return config;
});

export default api;

export function getErrorMessage(err: unknown, fallback = "Something went wrong"): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: string; message?: string } | undefined;
    return data?.error || data?.message || err.message || fallback;
  }
  return err instanceof Error ? err.message : fallback;
}

export const login = (email: string, password: string) =>
  api.post<{ token: string; name?: string; email: string }>("/auth/login", { email, password });

export const register = (name: string, email: string, password: string) =>
  api.post<{ token: string; name?: string; email: string }>("/auth/register", { name, email, password });

export const getCategories = () => api.get<Category[]>("/categories");

export const getPinCode = (latitude: number, longitude: number) =>
  api.get<PinCodeResponse>("/location/reverse", { params: { latitude, longitude } });

export const getShortCode = (latitude: number, longitude: number) =>
  api.get<{ plusCode: string; locality?: string }>("/location/shortcode", { params: { latitude, longitude } });

export const searchLocation = (query: string) =>
  api.get<Coordinates>("/location/search", { params: { query } });

export const getRoute = (fromLat: number, fromLon: number, toLat: number, toLon: number, profile = "driving") =>
  api.get<RouteResponse>("/location/route", { params: { fromLat, fromLon, toLat, toLon, profile } });

export const getPlacesInBounds = (
  minLat: number,
  maxLat: number,
  minLng: number,
  maxLng: number,
  type?: string
) => api.get<MapPlace[]>("/places/map", { params: { minLat, maxLat, minLng, maxLng, type } });

export const getLivePlaces = (
  minLat: number,
  maxLat: number,
  minLng: number,
  maxLng: number,
  type?: string
) => api.get<LivePlace[]>("/places/live", { params: { minLat, maxLat, minLng, maxLng, type } });

export const importBounds = (
  minLat: number,
  maxLat: number,
  minLng: number,
  maxLng: number,
  type?: string
) => api.post<{ imported: number }>("/places/import-bounds", null, { params: { minLat, maxLat, minLng, maxLng, type } });

export const getPlacesCount = () => api.get<{ count: number }>("/places/count");

export const autoImportOsm = (lat: number, lng: number, radiusKm = 5) =>
  api.post<{ imported: number }>("/places/auto-import", null, { params: { lat, lng, radiusKm } });



export const createPlace = (place: Partial<Place>) => api.post<Place>("/places", place);

export const findNearest = (params: NearestRequest) => api.post<Place[]>("/places/nearest", params);

export const searchPlaces = (keyword: string, pinCode: string, type: string, page = 0, size = 10) =>
  api.get<SearchResult<Place>>("/places/search", { params: { keyword, pinCode, type, page, size } });

export const findByType = (type: string) => api.get<Place[]>(`/places/type/${type}`);

export const getPlace = (id: string) => api.get<Place>(`/places/${id}`);

export const updatePlace = (id: string, place: Partial<Place>) => api.put<Place>(`/places/${id}`, place);

export const getMyPlaces = () => api.get<Place[]>("/places/mine");

export const deletePlace = (id: string) => api.delete<void>(`/places/${id}`);
