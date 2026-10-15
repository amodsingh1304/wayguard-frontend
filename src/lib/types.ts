export interface User {
  id?: string;
  name?: string;
  email: string;
  token: string;
}

export interface Category {
  type: string;
  name: string;
}

export interface Place {
  id: string;
  name: string;
  type: string;
  address: string;
  postalCode?: string;
  city?: string;
  state?: string;
  country?: string;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string;
  email?: string;
  website?: string;
  description?: string;
  rating?: number;
  distanceInKm?: number;
  categoryName?: string;
  extraDetails?: Record<string, string>;
  openingHours?: string;
}

export interface MapPlace {
  id: string;
  name: string;
  type: string;
  latitude: number;
  longitude: number;
  address: string;
  postalCode?: string;
  phone?: string;
}

export interface LivePlace {
  osmId: number;
  name: string;
  type: string;
  latitude: number;
  longitude: number;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  phone?: string;
  website?: string;
  openingHours?: string;
  extraDetails?: Record<string, string>;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface RouteResponse {
  distanceKm: number;
  durationMinutes: number;
  geometry: [number, number][];
  instructions?: string[];
}

export interface PageMetadata {
  size: number;
  number: number;
  totalElements: number;
  totalPages: number;
}

export interface SearchResult<T> {
  content: T[];
  page: PageMetadata;
}

export interface NearestRequest {
  latitude: number;
  longitude: number;
  radiusInKm: number;
  limit: number;
  type: string;
  pinCode?: string;
}

export interface PinCodeResponse {
  pinCode: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  road?: string;
  suburb?: string;
}
