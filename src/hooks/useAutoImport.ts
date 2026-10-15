"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { autoImportOsm, getPlacesCount } from "@/lib/api";

const STORAGE_KEY = "wg-auto-import-v3";

export function useAutoImport() {
  const { isLoggedIn } = useAuth();
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (!isLoggedIn || typeof window === "undefined") return;
    if (localStorage.getItem(STORAGE_KEY)) return;

    const run = async () => {
      try {
        const countRes = await getPlacesCount();
        if (countRes.data.count >= 10) {
          localStorage.setItem(STORAGE_KEY, "done");
          return;
        }
        setImporting(true);

        let lat = 28.6139;
        let lng = 77.209;
        if (navigator.geolocation) {
          try {
            const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
              navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true })
            );
            lat = pos.coords.latitude;
            lng = pos.coords.longitude;
          } catch {
            // use default Delhi/Noida center
          }
        }

        await autoImportOsm(lat, lng, 7);
        localStorage.setItem(STORAGE_KEY, "done");
        window.location.reload();
      } catch (e) {
        console.error("Auto import failed", e);
      } finally {
        setImporting(false);
      }
    };

    run();
  }, [isLoggedIn]);

  return importing;
}
