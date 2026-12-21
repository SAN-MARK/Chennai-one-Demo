export interface RealOsmBusStop {
  id: string;
  name: string;
  lat: number;
  lng: number;
  source: 'osm';
}

const osmStopsCache = new Map<string, RealOsmBusStop[]>();
const localityCache = new Map<string, string>();
const roadRouteCache = new Map<string, [number, number][]>();

function gridKey(lat: number, lng: number, precision = 3): string {
  return `${lat.toFixed(precision)},${lng.toFixed(precision)}`;
}

/**
 * Fetch REAL verified road-level bus stop nodes from OpenStreetMap Overpass API.
 * Returns empty array safely if offline/rate-limited so UI falls back cleanly.
 */
export async function fetchNearbyOsmStops(
  lat: number,
  lng: number,
  radiusMeters = 2000
): Promise<RealOsmBusStop[]> {
  const key = `${gridKey(lat, lng, 2)}:${radiusMeters}`;
  if (osmStopsCache.has(key)) {
    return osmStopsCache.get(key)!;
  }

  const query = `[out:json][timeout:10];(node["highway"="bus_stop"](around:${radiusMeters},${lat},${lng});node["public_transport"="platform"]["bus"="yes"](around:${radiusMeters},${lat},${lng}););out body 60;`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return [];

    const data = await res.json();
    const elements: any[] = Array.isArray(data?.elements) ? data.elements : [];

    const seenNames = new Set<string>();
    const stops: RealOsmBusStop[] = [];
    for (const el of elements) {
      if (typeof el.lat !== 'number' || typeof el.lon !== 'number') continue;
      const rawName = (el.tags?.name || el.tags?.['name:en'] || '').trim();
      const name = rawName || 'MTC Bus Stop';
      const dedupeKey = `${name.toLowerCase()}:${el.lat.toFixed(4)},${el.lon.toFixed(4)}`;
      if (seenNames.has(dedupeKey)) continue;
      seenNames.add(dedupeKey);
      stops.push({
        id: `osm-${el.id}`,
        name,
        lat: el.lat,
        lng: el.lon,
        source: 'osm',
      });
    }

    osmStopsCache.set(key, stops);
    return stops;
  } catch {
    return [];
  }
}

/**
 * Reverse geocode user's real GPS coordinates to exact Chennai neighborhood name via Nominatim OSM.
 */
export async function fetchLocalityName(lat: number, lng: number): Promise<string | null> {
  const key = gridKey(lat, lng, 3);
  if (localityCache.has(key)) {
    return localityCache.get(key)!;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1`,
      {
        headers: { 'Accept-Language': 'en' },
        signal: controller.signal,
      }
    );
    clearTimeout(timeout);
    if (!res.ok) return null;

    const data = await res.json();
    const addr = data?.address || {};
    const locality =
      addr.suburb ||
      addr.neighbourhood ||
      addr.quarter ||
      addr.village ||
      addr.town ||
      addr.city_district ||
      addr.city ||
      null;

    if (locality && typeof locality === 'string') {
      localityCache.set(key, locality);
      return locality;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Snap an ordered list of bus stop waypoints to REAL Chennai roads using OSRM free router.
 * Prevents straight diagonal lines cutting through lakes, buildings, or empty land.
 */
export async function fetchRoadRouteGeometry(
  cacheKey: string,
  waypoints: { lat: number; lng: number }[]
): Promise<[number, number][] | null> {
  if (waypoints.length < 2) return null;
  if (roadRouteCache.has(cacheKey)) {
    return roadRouteCache.get(cacheKey)!;
  }

  // Downsample politely if >14 waypoints so public OSRM accepts quickly
  let sampled = waypoints;
  if (waypoints.length > 14) {
    const step = (waypoints.length - 1) / 13;
    sampled = Array.from({ length: 14 }, (_, i) => waypoints[Math.round(i * step)]);
  }

  const coordsParam = sampled.map((w) => `${w.lng.toFixed(6)},${w.lat.toFixed(6)}`).join(';');

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${coordsParam}?overview=full&geometries=geojson`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    if (!res.ok) return null;

    const data = await res.json();
    const geoCoords: [number, number][] | undefined = data?.routes?.[0]?.geometry?.coordinates;
    if (!Array.isArray(geoCoords) || geoCoords.length < 2) return null;

    // GeoJSON returns [lng, lat] — convert to Leaflet [lat, lng]
    const leafletCoords: [number, number][] = geoCoords.map(([lng, lat]) => [lat, lng]);
    roadRouteCache.set(cacheKey, leafletCoords);
    return leafletCoords;
  } catch {
    return null;
  }
}
