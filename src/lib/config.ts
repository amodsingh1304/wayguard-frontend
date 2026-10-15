export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080/api/v1";
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1$/, "");
export const AUTH_STORAGE_KEY = "wayguard-user";
