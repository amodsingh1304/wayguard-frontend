"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet.markercluster";
import { LivePlace, RouteResponse } from "@/lib/types";
import { getCategories, getPlacesInBounds, getPinCode, getShortCode, getLivePlaces, createPlace, importBounds, getErrorMessage, searchLocation, getRoute } from "@/lib/api";
import { fetchOsmPlaces } from "@/lib/overpass";
import { getCategoryIcon, getCategoryStyle } from "./categoryIcon";

const LIVE_CACHE_TTL_MS = 2 * 60 * 1000;

interface ClusterMapProps {
  initialCenter?: { lat: number; lng: number };
}

export default function ClusterMap({ initialCenter }: ClusterMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const clusterRef = useRef<L.MarkerClusterGroup | null>(null);
  const liveLayerRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);
  const accuracyRef = useRef<L.Circle | null>(null);
  const userLocationRef = useRef<{ lat: number; lng: number } | null>(null);
  const [categories, setCategories] = useState<{ type: string; name: string }[]>([]);
  const [selectedType, setSelectedType] = useState<string>("");
  const selectedTypeRef = useRef(selectedType);
  const [showLive, setShowLive] = useState(true);
  const showLiveRef = useRef(showLive);
  const [loading, setLoading] = useState(false);
  const loadingRef = useRef(false);
  const [liveLoading, setLiveLoading] = useState(false);
  const liveLoadingRef = useRef(false);
  const [locationError, setLocationError] = useState("");
  const [liveError, setLiveError] = useState("");
  const [liveCount, setLiveCount] = useState(0);
  const [importing, setImporting] = useState(false);
  const moveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveCacheRef = useRef(new Map<string, { at: number; places: LivePlace[] }>());
  const liveBlockedUntilRef = useRef(0);

  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const endpointsLayerRef = useRef<L.LayerGroup | null>(null);
  const pickTargetRef = useRef<"from" | "to" | null>(null);
  const [directionsOpen, setDirectionsOpen] = useState(false);
  const [fromText, setFromText] = useState("");
  const [toText, setToText] = useState("");
  const [fromCoord, setFromCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [toCoord, setToCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [pickTarget, setPickTarget] = useState<"from" | "to" | null>(null);
  const [routeProfile, setRouteProfile] = useState<"driving" | "foot" | "bike">("driving");
  const [route, setRoute] = useState<RouteResponse | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState("");

  useEffect(() => {
    selectedTypeRef.current = selectedType;
  }, [selectedType]);

  useEffect(() => {
    showLiveRef.current = showLive;
  }, [showLive]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const center = initialCenter || { lat: 28.6139, lng: 77.209 };
    mapRef.current = L.map(containerRef.current).setView([center.lat, center.lng], 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(mapRef.current);

    clusterRef.current = L.markerClusterGroup().addTo(mapRef.current);
    liveLayerRef.current = L.layerGroup().addTo(mapRef.current);
    endpointsLayerRef.current = L.layerGroup().addTo(mapRef.current);
    routeLayerRef.current = L.layerGroup().addTo(mapRef.current);

    mapRef.current.on("click", (e: L.LeafletMouseEvent) => {
      const target = pickTargetRef.current;
      if (!target) return;
      const pt = { lat: e.latlng.lat, lng: e.latlng.lng };
      if (target === "from") {
        setFromCoord(pt);
        setFromText(`${pt.lat.toFixed(5)}, ${pt.lng.toFixed(5)}`);
      } else {
        setToCoord(pt);
        setToText(`${pt.lat.toFixed(5)}, ${pt.lng.toFixed(5)}`);
      }
      pickTargetRef.current = null;
      setPickTarget(null);
    });

    const handleMoveEnd = () => {
      if (!mapRef.current) return;
      if (moveTimeoutRef.current) clearTimeout(moveTimeoutRef.current);
      if (liveTimeoutRef.current) clearTimeout(liveTimeoutRef.current);
      moveTimeoutRef.current = setTimeout(() => {
        if (!mapRef.current) return;
        loadPlaces(mapRef.current.getBounds(), selectedTypeRef.current);
      }, 350);
      liveTimeoutRef.current = setTimeout(() => {
        if (!mapRef.current || !showLiveRef.current) return;
        loadLive(mapRef.current.getBounds(), selectedTypeRef.current);
      }, 1200);
    };

    mapRef.current.on("moveend", handleMoveEnd);
    handleMoveEnd();

    const frame = requestAnimationFrame(() => {
      locateUser(true);
    });

    getCategories().then((r) => setCategories(r.data)).catch(() => setCategories([]));

    return () => {
      cancelAnimationFrame(frame);
      if (moveTimeoutRef.current) clearTimeout(moveTimeoutRef.current);
      if (liveTimeoutRef.current) clearTimeout(liveTimeoutRef.current);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;
    const id = requestAnimationFrame(() => {
      if (!mapRef.current) return;
      loadPlaces(mapRef.current.getBounds(), selectedType);
    });
    return () => cancelAnimationFrame(id);
  }, [selectedType]);

  useEffect(() => {
    if (!mapRef.current) return;
    const id = requestAnimationFrame(() => {
      if (!mapRef.current) return;
      if (showLive) {
        loadLive(mapRef.current.getBounds(), selectedType);
      } else {
        liveLayerRef.current?.clearLayers();
        setLiveCount(0);
      }
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showLive]);

  function locateUser(recenter: boolean) {
    if (!navigator.geolocation || !mapRef.current) {
      setLocationError("Geolocation is not supported in this browser.");
      return;
    }
    setLocationError("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        if (!mapRef.current) return;

        if (userMarkerRef.current) {
          userMarkerRef.current.setLatLng([latitude, longitude]);
        } else {
          userMarkerRef.current = L.circleMarker([latitude, longitude], {
            radius: 10,
            fillColor: "#2563eb",
            color: "#ffffff",
            weight: 2,
            opacity: 1,
            fillOpacity: 1,
            pane: "markerPane",
          }).addTo(mapRef.current);
        }
        userMarkerRef.current.bindPopup("Locating your address...").openPopup();

        if (accuracyRef.current) {
          accuracyRef.current.setLatLng([latitude, longitude]);
          accuracyRef.current.setRadius(accuracy);
        } else {
          accuracyRef.current = L.circle([latitude, longitude], {
            radius: accuracy,
            color: "#2563eb",
            fillColor: "#2563eb",
            fillOpacity: 0.15,
            weight: 1,
          }).addTo(mapRef.current);
        }

        if (recenter && mapRef.current) {
          mapRef.current.setView([latitude, longitude], 16);
        }

        userLocationRef.current = { lat: latitude, lng: longitude };

        try {
          const [pinRes, codeRes] = await Promise.all([
            getPinCode(latitude, longitude),
            getShortCode(latitude, longitude),
          ]);
          const d = pinRes.data;
          const plusCode = codeRes.data.plusCode;
          const locality = codeRes.data.locality;
          const codeDisplay = locality ? `${plusCode} ${locality}` : plusCode;
          const popupHtml = `<div class="text-sm">
            <b class="text-blue-600">You are here</b><br/>
            ${d.address ? `<span class="text-slate-700">${escapeHtml(d.address)}</span><br/>` : ""}
            ${d.road ? `<span class="text-slate-600">Road: ${escapeHtml(d.road)}</span><br/>` : ""}
            ${d.suburb ? `<span class="text-slate-600">Area: ${escapeHtml(d.suburb)}</span><br/>` : ""}
            ${d.city ? `<span class="text-slate-600">City: ${escapeHtml(d.city)}</span><br/>` : ""}
            ${d.state ? `<span class="text-slate-600">State: ${escapeHtml(d.state)}</span><br/>` : ""}
            ${d.country ? `<span class="text-slate-600">Country: ${escapeHtml(d.country)}</span><br/>` : ""}
            ${d.pinCode ? `<span class="font-semibold text-slate-800">Pin Code: ${escapeHtml(d.pinCode)}</span><br/>` : ""}
            <span class="font-semibold text-emerald-700">Short Code: ${escapeHtml(codeDisplay)}</span>
          </div>`;
          userMarkerRef.current?.bindPopup(popupHtml);
        } catch {
          userMarkerRef.current?.bindPopup("You are here");
        }
      },
      (err) => {
        const message = err.code === 1 ? "Location access denied. Click My Location and allow permission." : "Could not get your location.";
        console.warn("Geolocation failed:", err.message);
        setLocationError(message);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  async function loadPlaces(bounds: L.LatLngBounds, type: string) {
    if (!mapRef.current || !clusterRef.current || loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    try {
      const ne = bounds.getNorthEast();
      const sw = bounds.getSouthWest();
      const response = await getPlacesInBounds(sw.lat, ne.lat, sw.lng, ne.lng, type || undefined);
      const places = response.data;
      if (!mapRef.current || !clusterRef.current) return;
      clusterRef.current.clearLayers();
      places.forEach((p) => {
        const marker = L.marker([p.latitude, p.longitude], { icon: getCategoryIcon(p.type) });
        const style = getCategoryStyle(p.type);
        const distance = userLocationRef.current
          ? distanceKm(userLocationRef.current.lat, userLocationRef.current.lng, p.latitude, p.longitude)
          : null;
        const popupHtml = `<div style="min-width:190px;font-family:sans-serif;">
          <div style="font-weight:700;font-size:15px;color:#1e293b;">${escapeHtml(p.name)}</div>
          <div style="display:inline-block;margin:4px 0;padding:2px 8px;border-radius:9999px;background:${style.color};color:#fff;font-size:11px;font-weight:600;text-transform:uppercase;">${escapeHtml(p.type)}</div>
          <div style="margin-top:4px;font-size:13px;color:#475569;line-height:1.4;">${escapeHtml(p.address)}${p.postalCode ? `, ${escapeHtml(p.postalCode)}` : ""}</div>
          ${distance !== null ? `<div style="margin-top:4px;font-size:13px;color:#059669;font-weight:600;">${distance.toFixed(2)} km away</div>` : ""}
          ${p.phone ? `<a href="tel:${encodeURIComponent(p.phone)}" style="display:inline-block;margin-top:8px;color:#2563eb;font-size:13px;font-weight:600;text-decoration:none;">Call ${escapeHtml(p.phone)}</a>` : ""}
          <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">
            <a href="https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}" target="_blank" rel="noreferrer" style="padding:4px 10px;border-radius:6px;background:#0f172a;color:#fff;font-size:12px;font-weight:600;text-decoration:none;">Directions</a>
            <a href="/place/${p.id}" style="padding:4px 10px;border-radius:6px;background:#2563eb;color:#fff;font-size:12px;font-weight:600;text-decoration:none;">View details</a>
          </div>
        </div>`;
        marker.bindPopup(popupHtml);
        clusterRef.current!.addLayer(marker);
      });
    } catch (e) {
      console.warn("Failed to load map places", e);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }

  function renderLive(places: LivePlace[]) {
    if (!mapRef.current || !liveLayerRef.current) return;
    liveLayerRef.current.clearLayers();
    setLiveCount(places.length);
    places.forEach((p) => {
      const marker = L.circleMarker([p.latitude, p.longitude], {
        radius: 6,
        fillColor: "#94a3b8",
        color: "#475569",
        weight: 1,
        opacity: 1,
        fillOpacity: 0.7,
      });
      marker.bindPopup(createLivePopup(p));
      liveLayerRef.current!.addLayer(marker);
    });
  }

  async function loadLive(bounds: L.LatLngBounds, type: string) {
    if (!mapRef.current || !liveLayerRef.current || liveLoadingRef.current) return;
    if (Date.now() < liveBlockedUntilRef.current) return;
    setLiveError("");
    const ne = bounds.getNorthEast();
    const sw = bounds.getSouthWest();
    const latSpan = ne.lat - sw.lat;
    const lngSpan = ne.lng - sw.lng;
    if (latSpan > 0.1 || lngSpan > 0.1) {
      setLiveError("Zoom in closer to load live data (area too large).");
      liveLayerRef.current.clearLayers();
      setLiveCount(0);
      return;
    }
    const key = `${type || "all"}|${sw.lat.toFixed(2)}|${ne.lat.toFixed(2)}|${sw.lng.toFixed(2)}|${ne.lng.toFixed(2)}`;
    const cached = liveCacheRef.current.get(key);
    if (cached && Date.now() - cached.at < LIVE_CACHE_TTL_MS) {
      renderLive(cached.places);
      return;
    }
    liveLoadingRef.current = true;
    setLiveLoading(true);
    try {
      let places: LivePlace[];
      try {
        const response = await getLivePlaces(sw.lat, ne.lat, sw.lng, ne.lng, type || undefined);
        places = response.data;
      } catch {
        places = await fetchOsmPlaces(sw.lat, ne.lat, sw.lng, ne.lng, type || undefined);
      }
      if (liveCacheRef.current.size > 30) liveCacheRef.current.clear();
      liveCacheRef.current.set(key, { at: Date.now(), places });
      liveBlockedUntilRef.current = 0;
      renderLive(places);
    } catch (e: unknown) {
      console.warn("Failed to load live places", e);
      liveBlockedUntilRef.current = Date.now() + 60_000;
      setLiveError(getErrorMessage(e, "OpenStreetMap is busy. Please wait and try again."));
    } finally {
      liveLoadingRef.current = false;
      setLiveLoading(false);
    }
  }

  function createLivePopup(p: LivePlace) {
    const style = getCategoryStyle(p.type);
    const container = document.createElement("div");
    container.style.minWidth = "190px";
    container.style.fontFamily = "sans-serif";
    container.innerHTML = `
      <div style="font-weight:700;font-size:15px;color:#1e293b;">${escapeHtml(p.name)}</div>
      <div style="display:inline-block;margin:4px 0;padding:2px 8px;border-radius:9999px;background:${style.color};color:#fff;font-size:11px;font-weight:600;text-transform:uppercase;">${escapeHtml(p.type)}</div>
      <div style="margin-top:4px;font-size:13px;color:#475569;line-height:1.4;">${escapeHtml(p.address || "")}${p.postalCode ? `, ${escapeHtml(p.postalCode)}` : ""}</div>
      <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">
        <button id="wg-add-${p.osmId}" style="padding:4px 10px;border-radius:6px;background:#059669;color:#fff;font-size:12px;font-weight:600;border:none;cursor:pointer;">Add to WayGuard</button>
        <a href="https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}" target="_blank" rel="noreferrer" style="padding:4px 10px;border-radius:6px;background:#0f172a;color:#fff;font-size:12px;font-weight:600;text-decoration:none;">Directions</a>
      </div>
    `;
    const btn = container.querySelector(`#wg-add-${p.osmId}`);
    if (btn) {
      btn.addEventListener("click", async () => {
        try {
          await createPlace({
            name: p.name,
            type: p.type,
            address: p.address || p.name,
            city: p.city,
            state: p.state,
            country: p.country,
            postalCode: p.postalCode,
            latitude: p.latitude,
            longitude: p.longitude,
            phone: p.phone,
            website: p.website,
            openingHours: p.openingHours,
            description: "Imported from OpenStreetMap",
          });
          (btn as HTMLButtonElement).textContent = "Added";
          (btn as HTMLButtonElement).disabled = true;
        } catch {
          (btn as HTMLButtonElement).textContent = "Failed";
        }
      });
    }
    return container;
  }

  function startPicking(target: "from" | "to") {
    pickTargetRef.current = target;
    setPickTarget(target);
  }

  function setEndpointMarker() {
    if (!endpointsLayerRef.current) return;
    endpointsLayerRef.current.clearLayers();
    if (fromCoord) {
      L.circleMarker([fromCoord.lat, fromCoord.lng], {
        radius: 8, fillColor: "#059669", color: "#fff", weight: 2, fillOpacity: 1,
      }).addTo(endpointsLayerRef.current).bindPopup("Start");
    }
    if (toCoord) {
      L.circleMarker([toCoord.lat, toCoord.lng], {
        radius: 8, fillColor: "#dc2626", color: "#fff", weight: 2, fillOpacity: 1,
      }).addTo(endpointsLayerRef.current).bindPopup("Destination");
    }
  }

  useEffect(() => {
    setEndpointMarker();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromCoord, toCoord]);

  async function resolveEndpoint(target: "from" | "to", text: string): Promise<{ lat: number; lng: number } | null> {
    const trimmed = text.trim();
    if (!trimmed) return null;
    const coordMatch = trimmed.match(/^(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)$/);
    if (coordMatch) {
      return { lat: parseFloat(coordMatch[1]), lng: parseFloat(coordMatch[2]) };
    }
    try {
      const res = await searchLocation(trimmed);
      return { lat: res.data.latitude, lng: res.data.longitude };
    } catch {
      return null;
    }
  }

  function assignMyLocation(target: "from" | "to") {
    const loc = userLocationRef.current;
    if (!loc) {
      locateUser(true);
      setRouteError("Getting your location... click again after the blue dot appears.");
      return;
    }
    if (target === "from") {
      setFromCoord(loc);
      setFromText("My Location");
    } else {
      setToCoord(loc);
      setToText("My Location");
    }
  }

  async function handleRoute() {
    setRouteError("");
    setRouteLoading(true);
    try {
      const from = fromCoord ?? await resolveEndpoint("from", fromText);
      const to = toCoord ?? await resolveEndpoint("to", toText);
      if (!from) { setRouteError("Could not find the starting location. Try an address, pin code, or click on the map."); setRouteLoading(false); return; }
      if (!to) { setRouteError("Could not find the destination. Try an address, pin code, or click on the map."); setRouteLoading(false); return; }
      setFromCoord(from);
      setToCoord(to);
      const res = await getRoute(from.lat, from.lng, to.lat, to.lng, routeProfile);
      drawRoute(res.data);
      setRoute(res.data);
    } catch (e: unknown) {
      setRoute(null);
      setRouteError(getErrorMessage(e, "Could not find a route"));
    } finally {
      setRouteLoading(false);
    }
  }

  function drawRoute(r: RouteResponse) {
    if (!mapRef.current || !routeLayerRef.current) return;
    routeLayerRef.current.clearLayers();
    if (r.geometry && r.geometry.length > 0) {
      const latLngs = r.geometry.map((coord) => [coord[1], coord[0]] as L.LatLngTuple);
      L.polyline(latLngs, { color: "#2563eb", weight: 5, opacity: 0.8 }).addTo(routeLayerRef.current);
      mapRef.current.fitBounds(L.latLngBounds(latLngs).pad(0.1));
    }
  }

  function clearRoute() {
    setRoute(null);
    setRouteError("");
    setFromText("");
    setToText("");
    setFromCoord(null);
    setToCoord(null);
    routeLayerRef.current?.clearLayers();
    endpointsLayerRef.current?.clearLayers();
  }

  async function handleImportAll() {
    if (!mapRef.current || importing) return;
    const bounds = mapRef.current.getBounds();
    const ne = bounds.getNorthEast();
    const sw = bounds.getSouthWest();
    const latSpan = ne.lat - sw.lat;
    const lngSpan = ne.lng - sw.lng;
    if (latSpan > 0.1 || lngSpan > 0.1) {
      alert("Zoom in closer to import live data (area too large).");
      return;
    }
    setImporting(true);
    try {
      const res = await importBounds(sw.lat, ne.lat, sw.lng, ne.lng, selectedType || undefined);
      alert(`Imported ${res.data.imported} live places into WayGuard`);
      loadPlaces(bounds, selectedType);
      if (showLive) loadLive(bounds, selectedType);
    } catch (e: unknown) {
      alert(getErrorMessage(e, "Failed to import live places"));
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-180px)] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white lg:flex-row">
      <aside className="flex shrink-0 flex-col gap-3 overflow-y-auto border-b border-slate-200 bg-slate-50 p-3 lg:h-full lg:w-80 lg:border-b-0 lg:border-r">
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Categories</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <FilterChip active={!selectedType} onClick={() => setSelectedType("")}>All</FilterChip>
            {categories.map((c) => (
              <FilterChip key={c.type} active={selectedType === c.type} onClick={() => setSelectedType(c.type)}>
                {c.name}
              </FilterChip>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Tools</h3>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDirectionsOpen(!directionsOpen)}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold shadow-sm transition ${
                directionsOpen ? "bg-blue-600 text-white hover:bg-blue-700" : "border border-blue-600 bg-white text-blue-600 hover:bg-blue-50"
              }`}
            >
              {directionsOpen ? "Hide Directions" : "Directions"}
            </button>
            <button
              type="button"
              onClick={() => setShowLive(!showLive)}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold shadow-sm transition ${
                showLive ? "bg-purple-600 text-white hover:bg-purple-700" : "border border-purple-600 bg-white text-purple-600 hover:bg-purple-50"
              }`}
            >
              {showLive ? "Hide Live" : "Show Live"}
            </button>
            {showLive && (
              <>
                <button
                  type="button"
                  onClick={() => mapRef.current && loadLive(mapRef.current.getBounds(), selectedType)}
                  disabled={liveLoading}
                  className="rounded-lg border border-purple-600 bg-white px-2 py-1.5 text-xs font-semibold text-purple-600 shadow-sm transition hover:bg-purple-50 disabled:opacity-50"
                >
                  Reload
                </button>
                <button
                  type="button"
                  onClick={handleImportAll}
                  disabled={importing}
                  className="rounded-lg bg-emerald-600 px-2 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {importing ? "Importing..." : "Import"}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => locateUser(true)}
              className="ml-auto rounded-lg bg-emerald-500 px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-600"
            >
              My Location
            </button>
          </div>
          {(loading || liveLoading) && (
            <p className="mt-1 text-xs text-slate-500">
              {loading && "Loading places..."}{loading && liveLoading && " · "}{liveLoading && "Live loading..."}
            </p>
          )}
        </section>

        {showLive && liveError ? (
          <p className="text-sm font-semibold text-red-600">{liveError}</p>
        ) : showLive ? (
          <p className="text-sm text-purple-700">
            Showing {liveCount} live real-world places from OpenStreetMap. Click a gray marker to add it to WayGuard.
          </p>
        ) : null}
        {locationError && <p className="text-sm font-semibold text-red-600">{locationError}</p>}

        {directionsOpen && (
          <section className="rounded-lg border border-blue-200 bg-blue-50 p-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-800">Directions</h3>
            <div className="mt-2 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="From: address, pin code, or pick on map"
                  value={fromText}
                  onChange={(e) => { setFromText(e.target.value); setFromCoord(null); }}
                  className="min-w-40 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
                <button type="button" onClick={() => startPicking("from")} className={`rounded-lg px-2 py-1.5 text-xs font-semibold ${pickTarget === "from" ? "bg-emerald-600 text-white" : "border border-emerald-600 text-emerald-700"}`}>
                  {pickTarget === "from" ? "Click map..." : "Pick"}
                </button>
                <button type="button" onClick={() => assignMyLocation("from")} className="rounded-lg border border-blue-600 px-2 py-1.5 text-xs font-semibold text-blue-600">
                  My Location
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="To: address, pin code, or pick on map"
                  value={toText}
                  onChange={(e) => { setToText(e.target.value); setToCoord(null); }}
                  className="min-w-40 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
                <button type="button" onClick={() => startPicking("to")} className={`rounded-lg px-2 py-1.5 text-xs font-semibold ${pickTarget === "to" ? "bg-red-600 text-white" : "border border-red-600 text-red-700"}`}>
                  {pickTarget === "to" ? "Click map..." : "Pick"}
                </button>
                <button type="button" onClick={() => assignMyLocation("to")} className="rounded-lg border border-blue-600 px-2 py-1.5 text-xs font-semibold text-blue-600">
                  My Location
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(["driving", "foot", "bike"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setRouteProfile(p)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${routeProfile === p ? "bg-slate-800 text-white" : "border border-slate-300 bg-white text-slate-600"}`}
                  >
                    {p === "driving" ? "Driving" : p === "foot" ? "Walking" : "Cycling"}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleRoute}
                  disabled={routeLoading}
                  className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {routeLoading ? "Finding route..." : "Get Route"}
                </button>
                {(route || fromCoord || toCoord) && (
                  <button type="button" onClick={clearRoute} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">
                    Clear
                  </button>
                )}
              </div>
              {routeError && <p className="text-sm font-semibold text-red-600">{routeError}</p>}
              {route && (
                <div className="mt-2 max-h-48 overflow-y-auto rounded-lg bg-white p-3">
                  <p className="text-sm font-semibold text-slate-800">
                    {route.distanceKm.toFixed(2)} km · {Math.round(route.durationMinutes)} min
                  </p>
                  {route.instructions && route.instructions.length > 0 && (
                    <ol className="mt-1 list-decimal pl-5 text-sm text-slate-600">
                      {route.instructions.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
            </div>
          </section>
        )}
      </aside>

      <div className="relative min-h-[400px] flex-1">
        <div ref={containerRef} className="leaflet-container absolute inset-0" />
      </div>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
        active ? "bg-blue-600 text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-blue-50"
      }`}
    >
      {children}
    </button>
  );
}

function escapeHtml(text: string): string {
  const div = typeof window !== "undefined" ? document.createElement("div") : null;
  if (!div) return text;
  div.textContent = text;
  return div.innerHTML;
}

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
