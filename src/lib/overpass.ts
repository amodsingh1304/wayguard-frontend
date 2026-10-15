import type { LivePlace } from "./types";

const OVERPASS_URLS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements: OverpassElement[];
}

const MAX_RESULTS = 400;

function mapType(tags: Record<string, string>): string {
  const amenity = tags.amenity || "";
  const shop = tags.shop || "";
  const tourism = tags.tourism || "";
  const leisure = tags.leisure || "";
  const office = tags.office || "";
  const healthcare = tags.healthcare || "";

  if (amenity === "hospital") return "HOSPITAL";
  if (amenity === "clinic" || amenity === "doctors" || healthcare) return "CLINIC";
  if (amenity === "pharmacy") return "PHARMACY";
  if (amenity === "atm") return "ATM";
  if (amenity === "bank" || office === "financial") return "BANK";
  if (amenity === "fuel") return "PETROL_PUMP";
  if (amenity === "restaurant" || amenity === "cafe" || amenity === "fast_food" || amenity === "bar" || amenity === "pub") return "RESTAURANT";
  if (amenity === "school" || amenity === "kindergarten") return "SCHOOL";
  if (amenity === "college" || amenity === "university") return "COLLEGE";
  if (tourism === "hotel" || tourism === "guest_house" || tourism === "hostel" || tourism === "motel") return "HOTEL";
  if (leisure === "fitness_centre" || leisure === "sports_centre") return "GYM";
  if (shop === "car_repair") return "MECHANIC";
  if (shop) return "SHOP";
  return "OTHER";
}

function toLivePlace(el: OverpassElement): LivePlace | null {
  const lat = el.type === "way" ? el.center?.lat : el.lat;
  const lon = el.type === "way" ? el.center?.lon : el.lon;
  if (lat == null || lon == null) return null;
  const tags = el.tags || {};
  const address =
    [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ") ||
    tags["addr:full"];

  return {
    osmId: el.id,
    name: tags.name || "Unnamed",
    type: mapType(tags),
    latitude: lat,
    longitude: lon,
    address,
    city: tags["addr:city"],
    state: tags["addr:state"],
    country: tags["addr:country"],
    postalCode: tags["addr:postcode"],
    phone: tags.phone || tags["contact:phone"],
    website: tags.website || tags["contact:website"],
    openingHours: tags.opening_hours,
    extraDetails: {
      ...(tags.cuisine ? { cuisine: tags.cuisine } : {}),
      ...(tags.brand ? { brand: tags.brand } : {}),
      ...(tags["addr:district"] ? { district: tags["addr:district"] } : {}),
    },
  };
}

export async function fetchOsmPlaces(
  minLat: number,
  maxLat: number,
  minLng: number,
  maxLng: number,
  type?: string
): Promise<LivePlace[]> {
  const bbox = `(${minLat},${minLng},${maxLat},${maxLng})`;
  const query = `
    [out:json][timeout:25];
    (
      node["amenity"]["name"]${bbox};
      node["shop"]["name"]${bbox};
      node["tourism"]["name"]${bbox};
      node["leisure"]["name"]${bbox};
      node["office"]["name"]${bbox};
      node["healthcare"]["name"]${bbox};
      node["craft"]["name"]${bbox};
      way["amenity"]["name"]${bbox};
      way["shop"]["name"]${bbox};
      way["tourism"]["name"]${bbox};
      way["office"]["name"]${bbox};
      way["building"]["name"]${bbox};
    );
    out center;
  `;

  for (const url of OVERPASS_URLS) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`Overpass request failed (${res.status})`);

      const json = (await res.json()) as OverpassResponse;
      const normalized = type?.toUpperCase();
      return json.elements
        .map(toLivePlace)
        .filter((p): p is LivePlace => p !== null && (!normalized || p.type === normalized))
        .slice(0, MAX_RESULTS);
    } catch {
      // Try the next Overpass mirror
    }
  }
  throw new Error("OpenStreetMap is busy or unreachable. Please wait a moment and try again.");
}
