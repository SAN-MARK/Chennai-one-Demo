import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  ArrowUpDown,
  ArrowUpRight,
  Bus,
  Layers,
  LocateFixed,
  Loader2,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import {
  ALL_MTC_ROUTES,
  MtcCatalogRoute,
  PINNED_CORRIDORS,
  ROUTE_CATEGORY_LABELS,
  getEtasForRoute,
} from '../data/mtcRoutes';
import {
  CHENNAI_STOPS_GEO,
  PlottedStop,
  StopCoord,
  findNearestStops,
  formatDistance,
  getPlottedStopsForCatalogRoute,
  getRoutesPassingStop,
  getStopCoordinates,
  haversineKm,
} from '../data/chennaiStopsGeo';
import { LocationStatus, UserGpsCoords } from '../hooks/useUserLocation';

const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
const GMP_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

interface LiveMapProps {
  userCoords: UserGpsCoords | null;
  locationStatus: LocationStatus;
  locationError: string | null;
  onRequestLocation: () => void;
  onClose?: () => void;
  initialQuery?: string;
  initialRouteNo?: string | null;
  initialStopName?: string | null;
  onConsumeInitial?: () => void;
}

interface TrackedRoute {
  key: string;
  routeNo: string;
  source: string;
  destination: string;
  color: string;
  stops: PlottedStop[];
  roadCoords: Array<{ lat: number; lng: number }>;
  distanceText?: string;
  durationText?: string;
  categoryLabel: string;
  notes?: string;
}

interface LiveBusUnit {
  id: string;
  routeKey: string;
  routeNo: string;
  coordIndex: number;
  direction: 1 | -1;
  speed: number;
  status: 'On Time' | 'Crowded' | 'Delayed';
}

interface NearbyStopPin {
  id: string;
  name: string;
  lat: number;
  lng: number;
  source: 'google' | 'mtc';
}

type MapLayerMode = 'roadmap' | 'satellite' | 'terrain';

// Default Chennai One South Chennai center (Sithalapakkam) until live GPS locks
const DEFAULT_AREA_CENTER = { lat: 12.8859, lng: 80.1866 };
const RADAR_RADIUS_M = 1400;

const ROUTE_PALETTE = [
  '#7c3aed',
  '#2563eb',
  '#db2777',
  '#059669',
  '#e11d48',
  '#0891b2',
  '#d97706',
  '#4f46e5',
];

function getColorForRoute(routeNo: string): string {
  const hash = routeNo.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return ROUTE_PALETTE[hash % ROUTE_PALETTE.length];
}

function isQuotaError(err: unknown): boolean {
  const msg = String(err || '');
  return (
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('QuotaExceededError') ||
    msg.includes('429')
  );
}

function triggerQuotaBanner() {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
}

function buildPinnedTrackedRoute(busNo: string): TrackedRoute | null {
  const corridor = PINNED_CORRIDORS.find((c) => c.busNumbers.includes(busNo));
  if (!corridor) return null;

  let rawStops: string[] = [corridor.from, corridor.to];
  if (corridor.id === 'sithalapakkam-medavakkam') {
    rawStops = ['Sithalapakkam', 'Vengaivasal', 'Perumbakkam', 'Medavakkam'];
  } else if (corridor.id === 'medavakkam-west-tambaram') {
    rawStops = ['Medavakkam', 'Sembakkam', 'Gowrivakkam', 'Selaiyur', 'East Tambaram', 'West Tambaram'];
  } else if (corridor.id === 'medavakkam-east-tambaram') {
    rawStops = ['Medavakkam', 'Sembakkam', 'Gowrivakkam', 'Selaiyur', 'East Tambaram'];
  } else if (corridor.id === 'west-tambaram-mannivakkam') {
    rawStops = ['West Tambaram', 'Mudichur', 'Mannivakkam'];
  }

  const stops: PlottedStop[] = rawStops
    .map((name) => {
      const c = getStopCoordinates(name);
      return c ? { name, lat: c.lat, lng: c.lng, isExact: true } : null;
    })
    .filter((s): s is PlottedStop => s !== null);

  if (stops.length < 2) return null;
  if (corridor.defaultReversed) stops.reverse();

  return {
    key: `pinned-${busNo}`,
    routeNo: busNo,
    source: stops[0].name,
    destination: stops[stops.length - 1].name,
    color: getColorForRoute(busNo),
    stops,
    roadCoords: stops.map((s) => ({ lat: s.lat, lng: s.lng })),
    categoryLabel: 'South Chennai Corridor',
  };
}

function buildCatalogTrackedRoute(route: MtcCatalogRoute): TrackedRoute | null {
  const stops = getPlottedStopsForCatalogRoute(route);
  if (stops.length < 2) return null;
  return {
    key: route.id,
    routeNo: route.routeNo,
    source: route.origin,
    destination: route.destination,
    color: getColorForRoute(route.routeNo),
    stops,
    roadCoords: stops.map((s) => ({ lat: s.lat, lng: s.lng })),
    categoryLabel: ROUTE_CATEGORY_LABELS[route.category],
    notes: route.notes,
  };
}

function buildSeedRoutesNear(lat: number, lng: number): TrackedRoute[] {
  const nearest = findNearestStops(lat, lng, 3);
  const routeNos = new Set<string>();

  for (const s of nearest) {
    s.routes.slice(0, 3).forEach((rn) => routeNos.add(rn));
  }

  if (haversineKm(lat, lng, DEFAULT_AREA_CENTER.lat, DEFAULT_AREA_CENTER.lng) < 8) {
    ['51B', '105A', '99', '95'].forEach((rn) => routeNos.add(rn));
  } else if (routeNos.size === 0) {
    ['21G', '102', '19B', '570'].forEach((rn) => routeNos.add(rn));
  }

  const built: TrackedRoute[] = [];
  for (const rn of [...routeNos].slice(0, 4)) {
    let tr = buildPinnedTrackedRoute(rn);
    if (!tr) {
      const cat = ALL_MTC_ROUTES.find(
        (r) => r.routeNo.toLowerCase() === rn.toLowerCase() && r.via.length >= 2
      );
      if (cat) tr = buildCatalogTrackedRoute(cat);
    }
    if (tr && tr.stops.length >= 2) {
      built.push(tr);
    }
  }
  return built;
}

function computeBearingDeg(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const dLat = b.lat - a.lat;
  const dLng = (b.lng - a.lng) * Math.cos(((a.lat + b.lat) * Math.PI) / 360);
  return (Math.atan2(dLng, dLat) * 180) / Math.PI;
}

function formatDuration(ms?: number | null): string | undefined {
  if (!ms || !Number.isFinite(ms)) return undefined;
  const mins = Math.max(1, Math.round(ms / 60000));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

/** Soft blue translucent 1.4 km radar ring managed via useRef (imperative Circle) */
function RadarCircle({ centerLat, centerLng }: { centerLat: number; centerLng: number }) {
  const map = useMap();
  const circleRef = useRef<google.maps.Circle | null>(null);

  useEffect(() => {
    if (!map) return;
    if (!circleRef.current) {
      circleRef.current = new google.maps.Circle({
        map,
        center: { lat: centerLat, lng: centerLng },
        radius: RADAR_RADIUS_M,
        strokeColor: '#2563eb',
        strokeOpacity: 0.28,
        strokeWeight: 1.2,
        fillColor: '#3b82f6',
        fillOpacity: 0.11,
        clickable: false,
        zIndex: 1,
      });
    } else {
      circleRef.current.setCenter({ lat: centerLat, lng: centerLng });
      if (circleRef.current.getMap() !== map) {
        circleRef.current.setMap(map);
      }
    }
  }, [map, centerLat, centerLng]);

  useEffect(() => {
    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
    };
  }, []);

  return null;
}

/** Imperative camera controller so declarative re-renders never snap user drags back */
function MapCameraController({
  target,
  zoom,
  boundsStops,
  version,
}: {
  target: { lat: number; lng: number } | null;
  zoom: number;
  boundsStops: PlottedStop[] | null;
  version: number;
}) {
  const map = useMap();
  const lastVersionRef = useRef<number>(-1);

  useEffect(() => {
    if (!map || version === lastVersionRef.current) return;
    lastVersionRef.current = version;

    if (boundsStops && boundsStops.length >= 2) {
      const bounds = new google.maps.LatLngBounds();
      boundsStops.forEach((s) => bounds.extend({ lat: s.lat, lng: s.lng }));
      map.fitBounds(bounds, { top: 72, right: 44, bottom: 260, left: 44 });
    } else if (target) {
      map.panTo(target);
      map.setZoom(zoom);
    }
  }, [map, target, zoom, boundsStops, version]);

  return null;
}

/**
 * Modern Routes API road-snapped polyline renderer using useMapsLibrary('routes')
 * and Route.createPolylines() stored in useRef (NO legacy DirectionsService).
 */
function GoogleRouteRenderer({
  routeKey,
  color,
  stops,
  onComputed,
  onBusyChange,
}: {
  routeKey: string;
  color: string;
  stops: PlottedStop[];
  onComputed: (
    routeKey: string,
    path: Array<{ lat: number; lng: number }>,
    distanceText?: string,
    durationText?: string
  ) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;
  } | null>(null);
  const onComputedRef = useRef(onComputed);
  const onBusyRef = useRef(onBusyChange);
  onComputedRef.current = onComputed;
  onBusyRef.current = onBusyChange;

  const originLat = stops[0]?.lat ?? 0;
  const originLng = stops[0]?.lng ?? 0;
  const destLat = stops[stops.length - 1]?.lat ?? 0;
  const destLng = stops[stops.length - 1]?.lng ?? 0;
  const intermediatesKey = stops
    .slice(1, Math.min(stops.length - 1, 9))
    .map((s) => `${s.lat.toFixed(4)},${s.lng.toFixed(4)}`)
    .join('|');
  const requestKey = `${routeKey}:${originLat.toFixed(4)},${originLng.toFixed(4)}->${destLat.toFixed(4)},${destLng.toFixed(4)}:${intermediatesKey}`;

  useEffect(() => {
    if (!map || !routesLib || stops.length < 2) return;

    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const intermediates = intermediatesKey
        ? intermediatesKey.split('|').map((pair) => {
            const [lat, lng] = pair.split(',').map(Number);
            return { location: { lat, lng } };
          })
        : undefined;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng },
        ...(intermediates && intermediates.length > 0 ? { intermediates } : {}),
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      onBusyRef.current(true);
      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        onBusyRef.current(false);

        const route = routes?.[0];
        if (!route) return;

        // Render outer white halo + colored route line
        const haloLines = route.createPolylines();
        haloLines.forEach((line) => {
          line.setOptions({
            strokeColor: '#ffffff',
            strokeOpacity: 0.92,
            strokeWeight: 9,
            zIndex: 10,
          });
          line.setMap(map);
        });

        const mainLines = route.createPolylines();
        mainLines.forEach((line) => {
          line.setOptions({
            strokeColor: color,
            strokeOpacity: 0.95,
            strokeWeight: 5.5,
            zIndex: 11,
          });
          line.setMap(map);
        });

        polylinesRef.current = [...haloLines, ...mainLines];

        const rawPath = (route.path || []).map((pt) => ({
          lat: Number(pt.lat),
          lng: Number(pt.lng),
        }));
        const distanceText =
          typeof route.distanceMeters === 'number'
            ? `${(route.distanceMeters / 1000).toFixed(1)} km`
            : undefined;
        const durationText = formatDuration(route.durationMillis);

        if (rawPath.length >= 2) {
          onComputedRef.current(routeKey, rawPath, distanceText, durationText);
        }

        if (route.viewport) {
          map.fitBounds(route.viewport, { top: 72, right: 44, bottom: 260, left: 44 });
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        // Latch on error so we never auto-retry loops on quota/permission errors
        lastFetchedKeyRef.current = requestKey;
        onBusyRef.current(false);
        if (isQuotaError(err)) {
          triggerQuotaBanner();
        }
        console.error('Google Route.computeRoutes failed:', err);

        // Fallback visual polyline connecting the verified stop coordinates
        const fallbackPath = stops.map((s) => ({ lat: s.lat, lng: s.lng }));
        const line = new google.maps.Polyline({
          path: fallbackPath,
          strokeColor: color,
          strokeOpacity: 0.8,
          strokeWeight: 4,
          geodesic: true,
          map,
          zIndex: 10,
        });
        polylinesRef.current = [line];
      });

    return () => {
      cancelled = true;
    };
  }, [map, routesLib, requestKey, routeKey, color, originLat, originLng, destLat, destLng, intermediatesKey]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

/** Nearby bus stops fetcher using modern Places API (New) Place.searchNearby */
function NearbyPlacesStopsLoader({
  enabled,
  centerLat,
  centerLng,
  onStopsLoaded,
  onLoadingChange,
}: {
  enabled: boolean;
  centerLat: number;
  centerLng: number;
  onStopsLoaded: (stops: NearbyStopPin[]) => void;
  onLoadingChange: (loading: boolean) => void;
}) {
  const placesLib = useMapsLibrary('places');
  const lastKeyRef = useRef<string | null>(null);
  const onStopsRef = useRef(onStopsLoaded);
  const onLoadingRef = useRef(onLoadingChange);
  onStopsRef.current = onStopsLoaded;
  onLoadingRef.current = onLoadingChange;

  // Grid-round coordinates (~220m) so tiny GPS jitter does not re-bill Places searchNearby
  const gridKey = `${centerLat.toFixed(3)},${centerLng.toFixed(3)}`;

  useEffect(() => {
    if (!enabled) {
      onStopsRef.current([]);
      onLoadingRef.current(false);
      return;
    }
    if (!placesLib) return;
    if (lastKeyRef.current === gridKey) return;

    let cancelled = false;
    onLoadingRef.current(true);

    placesLib.Place.searchNearby({
      fields: ['id', 'displayName', 'location'],
      locationRestriction: {
        center: { lat: centerLat, lng: centerLng },
        radius: 1800,
      },
      includedPrimaryTypes: ['bus_stop', 'bus_station', 'transit_station'],
      maxResultCount: 16,
      language: 'en',
      region: 'IN',
    })
      .then(({ places }) => {
        if (cancelled) return;
        lastKeyRef.current = gridKey;
        const mapped: NearbyStopPin[] = (places || [])
          .filter((p) => p.location)
          .map((p, idx) => ({
            id: p.id || `gmp-stop-${idx}`,
            name: p.displayName || 'Bus Stop',
            lat: p.location!.lat(),
            lng: p.location!.lng(),
            source: 'google' as const,
          }));

        if (mapped.length > 0) {
          onStopsRef.current(mapped);
        } else {
          const fallback = findNearestStops(centerLat, centerLng, 14).map((s) => ({
            id: `mtc-${s.name}`,
            name: s.name,
            lat: s.lat,
            lng: s.lng,
            source: 'mtc' as const,
          }));
          onStopsRef.current(fallback);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        lastKeyRef.current = gridKey;
        if (isQuotaError(err)) triggerQuotaBanner();
        console.error('Places searchNearby failed:', err);
        const fallback = findNearestStops(centerLat, centerLng, 14).map((s) => ({
          id: `mtc-${s.name}`,
          name: s.name,
          lat: s.lat,
          lng: s.lng,
          source: 'mtc' as const,
        }));
        onStopsRef.current(fallback);
      })
      .finally(() => {
        if (!cancelled) onLoadingRef.current(false);
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, placesLib, gridKey, centerLat, centerLng]);

  return null;
}

/** Iconic top-down lavender bus roof SVG + directional blue arrow + floating route label badge */
function LavenderBusMarkerContent({
  routeNo,
  headingDeg,
  isSelected,
}: {
  routeNo: string;
  headingDeg: number;
  isSelected: boolean;
}) {
  return (
    <div
      className="relative w-[86px] h-[78px] cursor-pointer transition-transform duration-200"
      style={{ transform: `scale(${isSelected ? 1.14 : 1}) translateY(20px)` }}
    >
      <div
        className={`absolute left-1/2 top-0 -translate-x-1/2 inline-flex items-center gap-1 bg-white text-[#111827] px-1.5 py-[3px] rounded-lg whitespace-nowrap shadow-[0_3px_10px_rgba(15,23,42,0.18)] border ${
          isSelected ? 'border-[#1a73e8]' : 'border-slate-900/12'
        }`}
      >
        <span className="inline-block w-[9px] h-[8px] rounded-[2px] bg-slate-700 relative">
          <span className="absolute inset-[1.5px_1.5px_3px_1.5px] bg-slate-50 rounded-[1px]" />
        </span>
        <span className="text-[11.5px] font-bold leading-none">{routeNo}</span>
      </div>

      <div
        className="absolute left-1/2 top-[46px] w-[44px] h-[52px]"
        style={{ transform: `translate(-50%, -50%) rotate(${headingDeg.toFixed(1)}deg)` }}
      >
        <svg
          viewBox="0 0 24 14"
          className="absolute left-1/2 -top-[1px] -translate-x-1/2 w-[14px] h-[9px] drop-shadow-[0_1px_2px_rgba(26,115,232,0.35)]"
        >
          <path d="M12 1 L22 13 L2 13 Z" fill="#1a73e8" />
        </svg>
        <svg
          viewBox="0 0 28 48"
          className="absolute left-1/2 top-[10px] -translate-x-1/2 w-[21px] h-[36px] drop-shadow-[0_4px_7px_rgba(15,23,42,0.28)]"
        >
          <rect x="2" y="1" width="24" height="46" rx="5" fill="#d9b4e2" stroke="#7e4f8c" strokeWidth="1.2" />
          <rect x="4" y="4" width="20" height="6" rx="2" fill="#2d2638" />
          <rect x="4.5" y="12" width="19" height="26" rx="2.5" fill="#e7cbed" stroke="#b98ec4" strokeWidth="0.9" />
          <rect x="5" y="41" width="18" height="3.5" rx="1.5" fill="#3a2f47" opacity="0.85" />
          <line x1="1" y1="10" x2="2.5" y2="10" stroke="#7e4f8c" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="25.5" y1="10" x2="27" y2="10" stroke="#7e4f8c" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}

/** Iconic blue teardrop pin with white walking person icon */
function WalkingUserPinContent() {
  return (
    <div className="relative w-[44px] h-[54px] flex flex-col items-center cursor-pointer">
      <svg
        viewBox="0 0 44 50"
        width="42"
        height="48"
        className="drop-shadow-[0_4px_8px_rgba(26,115,232,0.38)]"
      >
        <path
          d="M22 2 C11.5 2 3 10.2 3 20.4 C3 33.4 22 47 22 47 C22 47 41 33.4 41 20.4 C41 10.2 32.5 2 22 2 Z"
          fill="#1769c7"
          stroke="#ffffff"
          strokeWidth="2"
        />
        <circle cx="24" cy="11.5" r="2.7" fill="#ffffff" />
        <path
          d="M23 15.5 L19.5 18 L18.2 21.5 M23 15.5 L25.5 20 L28.5 21.2 M22.5 16 L21.2 22.8 L17.8 29.8 M21.2 22.8 L25 26.5 L26.2 31.2"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="w-[7px] h-[3.5px] rounded-full bg-[#1769c7] opacity-85 -mt-[2px]" />
    </div>
  );
}

export default function LiveMap({
  userCoords,
  locationStatus,
  locationError,
  onRequestLocation,
  onClose,
  initialQuery,
  initialRouteNo,
  initialStopName,
  onConsumeInitial,
}: LiveMapProps) {
  const [showStops, setShowStops] = useState(false);
  const [mapLayer, setMapLayer] = useState<MapLayerMode>('roadmap');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [sheetMode, setSheetMode] = useState<'summary' | 'nearby' | 'route' | 'stop' | 'location'>(
    'summary'
  );
  const [localityName, setLocalityName] = useState<string>('Sithalapakkam');
  const [nearbyStops, setNearbyStops] = useState<NearbyStopPin[]>([]);
  const [loadingStops, setLoadingStops] = useState(false);
  const [routingBusy, setRoutingBusy] = useState(false);

  const [manualAnchor, setManualAnchor] = useState<StopCoord | null>(null);
  const activeCenter = useMemo<{ lat: number; lng: number }>(() => {
    if (manualAnchor) return { lat: manualAnchor.lat, lng: manualAnchor.lng };
    if (userCoords) return { lat: userCoords.lat, lng: userCoords.lng };
    return DEFAULT_AREA_CENTER;
  }, [manualAnchor, userCoords]);

  const [cameraState, setCameraState] = useState<{
    target: { lat: number; lng: number } | null;
    zoom: number;
    boundsStops: PlottedStop[] | null;
    version: number;
  }>({ target: DEFAULT_AREA_CENTER, zoom: 14, boundsStops: null, version: 0 });

  const panToPoint = useCallback((lat: number, lng: number, zoom = 15) => {
    setCameraState((prev) => ({
      target: { lat, lng },
      zoom,
      boundsStops: null,
      version: prev.version + 1,
    }));
  }, []);

  const fitRouteStops = useCallback((stops: PlottedStop[]) => {
    setCameraState((prev) => ({
      target: null,
      zoom: 14,
      boundsStops: stops,
      version: prev.version + 1,
    }));
  }, []);

  const [trackedRoutes, setTrackedRoutes] = useState<TrackedRoute[]>(() =>
    buildSeedRoutesNear(DEFAULT_AREA_CENTER.lat, DEFAULT_AREA_CENTER.lng)
  );
  const [buses, setBuses] = useState<LiveBusUnit[]>(() => {
    const seeded = buildSeedRoutesNear(DEFAULT_AREA_CENTER.lat, DEFAULT_AREA_CENTER.lng);
    return seeded.map((r, idx) => ({
      id: `${r.key}-bus-0`,
      routeKey: r.key,
      routeNo: r.routeNo,
      coordIndex: Math.min(r.roadCoords.length - 1, idx % Math.max(1, r.roadCoords.length)),
      direction: idx % 2 === 0 ? 1 : -1,
      speed: 26 + ((idx * 5) % 14),
      status: idx === 0 ? 'On Time' : idx === 2 ? 'Crowded' : 'On Time',
    }));
  });

  const [selectedRouteKey, setSelectedRouteKey] = useState<string | null>(null);
  const [selectedBusId, setSelectedBusId] = useState<string | null>(null);
  const [selectedStopInfo, setSelectedStopInfo] = useState<{
    name: string;
    lat: number;
    lng: number;
    source: 'google' | 'mtc';
  } | null>(null);
  const [routeReversed, setRouteReversed] = useState<Record<string, boolean>>({});
  const [didAutoSnapGps, setDidAutoSnapGps] = useState(false);
  const lastGeocodedRef = useRef<string | null>(null);

  // Snap to real GPS coordinates once locked + reverse geocode via server proxy (/api/maps/geocode)
  useEffect(() => {
    if (!userCoords) return;
    if (!didAutoSnapGps && !manualAnchor) {
      panToPoint(userCoords.lat, userCoords.lng, 14);
      setDidAutoSnapGps(true);
    }

    const geocodeKey = `${userCoords.lat.toFixed(3)},${userCoords.lng.toFixed(3)}`;
    if (manualAnchor || lastGeocodedRef.current === geocodeKey) return;
    lastGeocodedRef.current = geocodeKey;

    fetch(`/api/maps/geocode?lat=${encodeURIComponent(userCoords.lat)}&lng=${encodeURIComponent(userCoords.lng)}`)
      .then(async (res) => {
        if (res.status === 429) {
          triggerQuotaBanner();
          return null;
        }
        if (!res.ok) return null;
        return (await res.json()) as { areaName?: string | null; status?: string };
      })
      .then((data) => {
        if (data?.status === 'RESOURCE_EXHAUSTED') {
          triggerQuotaBanner();
          return;
        }
        if (data?.areaName && !manualAnchor) {
          setLocalityName(data.areaName);
        }
      })
      .catch(() => {
        // Silent fallback keeps verified default locality label
      });
  }, [userCoords, didAutoSnapGps, manualAnchor, panToPoint]);

  // Keep locality name in sync when user manually picks a Chennai area
  useEffect(() => {
    if (!manualAnchor) return;
    setLocalityName(manualAnchor.name);
    const seeded = buildSeedRoutesNear(manualAnchor.lat, manualAnchor.lng);
    setTrackedRoutes(seeded);
    setBuses(
      seeded.map((r, idx) => ({
        id: `${r.key}-bus-0`,
        routeKey: r.key,
        routeNo: r.routeNo,
        coordIndex: 0,
        direction: idx % 2 === 0 ? 1 : -1,
        speed: 26 + ((idx * 5) % 14),
        status: 'On Time',
      }))
    );
  }, [manualAnchor]);

  // Smoothly interpolate buses along the active route polyline
  useEffect(() => {
    const timer = setInterval(() => {
      setBuses((prev) =>
        prev.map((bus) => {
          const route = trackedRoutes.find((r) => r.key === bus.routeKey);
          if (!route || route.roadCoords.length < 2) return bus;
          const maxIdx = route.roadCoords.length - 1;
          const step = Math.max(1, Math.round(route.roadCoords.length / 70));
          let nextIdx = bus.coordIndex + step * bus.direction;
          let nextDir = bus.direction;
          if (nextIdx >= maxIdx) {
            nextIdx = maxIdx;
            nextDir = -1;
          } else if (nextIdx <= 0) {
            nextIdx = 0;
            nextDir = 1;
          }
          return { ...bus, coordIndex: nextIdx, direction: nextDir };
        })
      );
    }, 1800);
    return () => clearInterval(timer);
  }, [trackedRoutes]);

  const handleRouteComputed = useCallback(
    (
      routeKey: string,
      path: Array<{ lat: number; lng: number }>,
      distanceText?: string,
      durationText?: string
    ) => {
      setTrackedRoutes((prev) =>
        prev.map((r) =>
          r.key === routeKey
            ? {
                ...r,
                roadCoords: path,
                ...(distanceText ? { distanceText } : {}),
                ...(durationText ? { durationText } : {}),
              }
            : r
        )
      );
      setBuses((prev) =>
        prev.map((b) =>
          b.routeKey === routeKey
            ? { ...b, coordIndex: Math.min(path.length - 1, Math.floor(path.length / 3)) }
            : b
        )
      );
    },
    []
  );

  const selectAndPlotRoute = useCallback(
    (routeNo: string, catalogRoute?: MtcCatalogRoute) => {
      let target = trackedRoutes.find((r) =>
        catalogRoute
          ? r.key === catalogRoute.id
          : r.routeNo.toLowerCase() === routeNo.toLowerCase()
      );

      if (!target) {
        target = catalogRoute
          ? buildCatalogTrackedRoute(catalogRoute) || undefined
          : buildPinnedTrackedRoute(routeNo) || undefined;
        if (!target) {
          const match = ALL_MTC_ROUTES.find(
            (r) => r.routeNo.toLowerCase() === routeNo.toLowerCase()
          );
          if (match) target = buildCatalogTrackedRoute(match) || undefined;
        }
        if (target) {
          const added = target;
          setTrackedRoutes((prev) =>
            prev.some((r) => r.key === added.key) ? prev : [...prev, added]
          );
          setBuses((prev) =>
            prev.some((b) => b.routeKey === added.key)
              ? prev
              : [
                  ...prev,
                  {
                    id: `${added.key}-bus-0`,
                    routeKey: added.key,
                    routeNo: added.routeNo,
                    coordIndex: 0,
                    direction: 1,
                    speed: 28,
                    status: 'On Time',
                  },
                ]
          );
        }
      }

      if (target) {
        setSelectedRouteKey(target.key);
        setSelectedBusId(null);
        setSelectedStopInfo(null);
        setSearchFocused(false);
        setSheetMode('route');
        if (target.stops.length >= 2) {
          fitRouteStops(target.stops);
        }
      }
    },
    [trackedRoutes, fitRouteStops]
  );

  // Handle initial handoff from HomePage
  useEffect(() => {
    if (!initialQuery && !initialRouteNo && !initialStopName) return;
    if (initialRouteNo) {
      selectAndPlotRoute(initialRouteNo);
    } else if (initialStopName) {
      const stop = getStopCoordinates(initialStopName);
      if (stop) {
        setManualAnchor(stop);
        setSelectedStopInfo({ ...stop, source: 'mtc' });
        setSheetMode('stop');
        panToPoint(stop.lat, stop.lng, 15);
      }
    } else if (initialQuery) {
      setSearchQuery(initialQuery);
      setSearchFocused(true);
    }
    onConsumeInitial?.();
  }, [initialQuery, initialRouteNo, initialStopName, selectAndPlotRoute, panToPoint, onConsumeInitial]);

  const handleRecenterGps = () => {
    setManualAnchor(null);
    setSelectedRouteKey(null);
    setSelectedBusId(null);
    setSelectedStopInfo(null);
    setSheetMode('summary');
    if (userCoords) {
      panToPoint(userCoords.lat, userCoords.lng, 14);
    } else {
      onRequestLocation();
    }
  };

  const cycleMapLayer = () => {
    setMapLayer((prev) =>
      prev === 'roadmap' ? 'satellite' : prev === 'satellite' ? 'terrain' : 'roadmap'
    );
  };

  // Search across all 699 MTC routes + 4 pinned corridors + verified stops
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        pinned: [] as string[],
        stops: [] as StopCoord[],
        routes: [] as MtcCatalogRoute[],
      };
    }

    const pinnedSet = new Set<string>();
    PINNED_CORRIDORS.forEach((c) => {
      const hay = `${c.from} ${c.to} ${c.busNumbers.join(' ')}`.toLowerCase();
      if (hay.includes(q)) c.busNumbers.forEach((b) => pinnedSet.add(b));
    });

    const stops = CHENNAI_STOPS_GEO.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.aliases || []).some((a) => a.toLowerCase().includes(q))
    ).slice(0, 6);

    const routes = ALL_MTC_ROUTES.filter((r) => {
      const hay = `${r.routeNo} ${r.origin} ${r.destination} ${r.viaText}`.toLowerCase();
      return hay.includes(q);
    }).slice(0, 12);

    return { pinned: [...pinnedSet].slice(0, 6), stops, routes };
  }, [searchQuery]);

  const activeRouteObj = selectedRouteKey
    ? trackedRoutes.find((r) => r.key === selectedRouteKey) || null
    : null;
  const activeRouteRev = activeRouteObj ? !!routeReversed[activeRouteObj.key] : false;
  const activeRouteStops = activeRouteObj
    ? activeRouteRev
      ? [...activeRouteObj.stops].reverse()
      : activeRouteObj.stops
    : [];
  const selectedBus = buses.find((b) => b.id === selectedBusId) || null;
  const nearbyBusCount = trackedRoutes.length;

  const hasSearchHits =
    searchQuery.trim().length > 0 &&
    (searchResults.pinned.length > 0 ||
      searchResults.stops.length > 0 ||
      searchResults.routes.length > 0);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#eef4fa] font-sans select-none">
      {/* FULL-BLEED GOOGLE MAPS PLATFORM VIEW */}
      <div className="absolute inset-0 w-full h-full z-0">
        {GOOGLE_MAPS_API_KEY ? (
          <APIProvider
            apiKey={GOOGLE_MAPS_API_KEY}
            libraries={['marker', 'routes', 'places']}
            language="en"
            region="IN"
          >
            <GoogleMap
              mapId="DEMO_MAP_ID"
              mapTypeId={mapLayer}
              defaultCenter={DEFAULT_AREA_CENTER}
              defaultZoom={14}
              gestureHandling="greedy"
              disableDefaultUI={true}
              clickableIcons={false}
              internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
              className="w-full h-full"
            >
              <MapCameraController
                target={cameraState.target}
                zoom={cameraState.zoom}
                boundsStops={cameraState.boundsStops}
                version={cameraState.version}
              />

              {/* Soft blue 1.4 km GPS radar circle */}
              <RadarCircle centerLat={activeCenter.lat} centerLng={activeCenter.lng} />

              {/* Iconic blue teardrop walking user pin */}
              <AdvancedMarker
                position={activeCenter}
                zIndex={900}
                title="Your location"
                onClick={() => setSheetMode('location')}
              >
                <WalkingUserPinContent />
              </AdvancedMarker>

              {/* Selected Route: road-snapped Google Routes API polyline + stop dots */}
              {activeRouteObj && activeRouteStops.length >= 2 && (
                <>
                  <GoogleRouteRenderer
                    routeKey={activeRouteObj.key}
                    color={activeRouteObj.color}
                    stops={activeRouteStops}
                    onComputed={handleRouteComputed}
                    onBusyChange={setRoutingBusy}
                  />
                  {activeRouteStops.map((s, idx) => {
                    const isEnd = idx === 0 || idx === activeRouteStops.length - 1;
                    return (
                      <AdvancedMarker
                        key={`${activeRouteObj.key}-stop-${idx}`}
                        position={{ lat: s.lat, lng: s.lng }}
                        zIndex={isEnd ? 500 : 350}
                        title={s.name}
                        onClick={() => {
                          setSelectedStopInfo({ name: s.name, lat: s.lat, lng: s.lng, source: 'mtc' });
                          setSheetMode('stop');
                          panToPoint(s.lat, s.lng, 15);
                        }}
                      >
                        <div
                          className="rounded-full shadow-sm"
                          style={{
                            width: isEnd ? 14 : 10,
                            height: isEnd ? 14 : 10,
                            backgroundColor: isEnd ? activeRouteObj.color : '#ffffff',
                            border: `2.5px solid ${isEnd ? '#ffffff' : activeRouteObj.color}`,
                          }}
                        />
                      </AdvancedMarker>
                    );
                  })}
                </>
              )}

              {/* Nearby Bus Stops loaded via Places API (New) when Stops toggle is ON */}
              <NearbyPlacesStopsLoader
                enabled={showStops}
                centerLat={activeCenter.lat}
                centerLng={activeCenter.lng}
                onStopsLoaded={setNearbyStops}
                onLoadingChange={setLoadingStops}
              />

              {showStops &&
                nearbyStops.map((stop) => {
                  const isPicked = selectedStopInfo?.name === stop.name;
                  return (
                    <AdvancedMarker
                      key={stop.id}
                      position={{ lat: stop.lat, lng: stop.lng }}
                      zIndex={isPicked ? 820 : 220}
                      title={stop.name}
                      onClick={() => {
                        setSelectedStopInfo({
                          name: stop.name,
                          lat: stop.lat,
                          lng: stop.lng,
                          source: stop.source,
                        });
                        setSelectedRouteKey(null);
                        setSelectedBusId(null);
                        setSheetMode('stop');
                      }}
                    >
                      <div
                        className="flex items-center justify-center rounded-full shadow-md font-extrabold"
                        style={{
                          width: isPicked ? 24 : 19,
                          height: isPicked ? 24 : 19,
                          backgroundColor: isPicked ? '#ea4b51' : '#ffffff',
                          border: `2px solid ${isPicked ? '#ffffff' : '#1769c7'}`,
                          color: isPicked ? '#ffffff' : '#1769c7',
                          fontSize: isPicked ? 11 : 9.5,
                        }}
                      >
                        B
                      </div>
                    </AdvancedMarker>
                  );
                })}

              {/* Moving Top-Down Lavender Bus Markers */}
              {buses.map((bus) => {
                if (selectedRouteKey && bus.routeKey !== selectedRouteKey) return null;
                const route = trackedRoutes.find((r) => r.key === bus.routeKey);
                if (!route || route.roadCoords.length < 2) return null;

                const idx = Math.min(route.roadCoords.length - 1, Math.max(0, bus.coordIndex));
                const nextIdx = Math.min(
                  route.roadCoords.length - 1,
                  Math.max(0, idx + bus.direction)
                );
                const pos = route.roadCoords[idx];
                const nextPos =
                  idx === nextIdx
                    ? route.roadCoords[Math.max(0, idx - 1)]
                    : route.roadCoords[nextIdx];
                const heading = computeBearingDeg(pos, nextPos);
                const isSelected = selectedBusId === bus.id;

                return (
                  <AdvancedMarker
                    key={bus.id}
                    position={pos}
                    zIndex={isSelected ? 960 : 650}
                    title={`Bus ${bus.routeNo}`}
                    onClick={() => {
                      setSelectedBusId(bus.id);
                      setSelectedRouteKey(bus.routeKey);
                      setSelectedStopInfo(null);
                      setSheetMode('route');
                      panToPoint(pos.lat, pos.lng, 14);
                    }}
                  >
                    <LavenderBusMarkerContent
                      routeNo={bus.routeNo}
                      headingDeg={heading}
                      isSelected={isSelected}
                    />
                  </AdvancedMarker>
                );
              })}
            </GoogleMap>
          </APIProvider>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#eef4fa] px-6 text-center space-y-2">
            <MapPin className="w-8 h-8 text-[#1769c7]" />
            <p className="text-sm font-bold text-slate-800">Google Maps API key required</p>
            <p className="text-xs text-slate-600 max-w-[260px]">
              Configure your Maps key in project settings to display the live Chennai MTC Google Map.
            </p>
          </div>
        )}
      </div>

      {/* TOP-LEFT FLOATING DARK "Stops" TOGGLE PILL */}
      <div className="absolute top-3.5 left-4 z-[450]">
        <button
          type="button"
          onClick={() => setShowStops((prev) => !prev)}
          aria-pressed={showStops}
          className="h-[42px] pl-4 pr-2.5 rounded-full bg-[#24282e]/92 backdrop-blur-sm text-white shadow-[0_6px_18px_rgba(15,23,42,0.26)] flex items-center gap-2.5 active:scale-95 transition-transform cursor-pointer"
        >
          <span className="text-[14px] font-semibold tracking-tight whitespace-nowrap">
            {loadingStops ? 'Loading...' : 'Stops'}
          </span>
          <span
            className={`w-[38px] h-[22px] rounded-full p-[2px] transition-colors flex items-center ${
              showStops ? 'bg-[#1a73e8] justify-end' : 'bg-[#6b7280] justify-start'
            }`}
          >
            <span className="w-[18px] h-[18px] rounded-full bg-white shadow-sm" />
          </span>
        </button>
      </div>

      {/* TOP-RIGHT FLOATING WHITE CIRCULAR CLOSE & MAP LAYER BUTTONS */}
      <div className="absolute top-3.5 right-4 z-[450] flex flex-col items-center gap-2.5">
        <button
          type="button"
          onClick={() => (onClose ? onClose() : setSheetMode('summary'))}
          aria-label="Close tracker map"
          className="w-[42px] h-[42px] rounded-full bg-white text-[#111827] shadow-[0_6px_18px_rgba(15,23,42,0.18)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
        >
          <X className="w-5 h-5 stroke-[2.2]" />
        </button>

        <button
          type="button"
          onClick={cycleMapLayer}
          aria-label={`Switch map view (current: ${mapLayer})`}
          title={`Map view: ${mapLayer}`}
          className="w-[38px] h-[38px] rounded-full bg-white/95 text-[#1f2937] shadow-[0_4px_14px_rgba(15,23,42,0.16)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
        >
          <Layers className="w-4 h-4 stroke-[2.1]" />
        </button>
      </div>

      {/* BOTTOM-RIGHT FLOATING GPS RECENTER BUTTON */}
      <button
        type="button"
        onClick={handleRecenterGps}
        aria-label="Center on my GPS location"
        title="My GPS location"
        className={`absolute right-4 z-[450] w-[44px] h-[44px] rounded-full shadow-[0_6px_18px_rgba(15,23,42,0.2)] flex items-center justify-center active:scale-95 transition-all cursor-pointer ${
          locationStatus === 'active'
            ? 'bg-white text-[#1769c7]'
            : 'bg-white text-[#1f2937]'
        }`}
        style={{ bottom: sheetMode === 'summary' && !searchFocused ? '266px' : '372px' }}
      >
        {locationStatus === 'locating' ? (
          <Loader2 className="w-5 h-5 animate-spin text-[#1769c7]" />
        ) : (
          <LocateFixed className="w-5 h-5 stroke-[2.2]" />
        )}
      </button>

      {/* === WHITE ROUNDED BOTTOM SHEET === */}
      <div className="absolute inset-x-0 bottom-0 z-[460] bg-white rounded-t-[28px] shadow-[0_-10px_34px_rgba(15,23,42,0.14)] px-5 pt-2.5 pb-[100px] flex flex-col">
        <button
          type="button"
          onClick={() => setSheetMode((m) => (m === 'summary' ? 'nearby' : 'summary'))}
          aria-label="Toggle nearby buses sheet"
          className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3.5 cursor-pointer shrink-0"
        />

        {sheetMode === 'summary' && !searchFocused ? (
          <div className="text-center space-y-1.5 mb-5">
            <p className="text-[16px] font-medium text-[#111827] leading-snug">
              You are in{' '}
              <button
                type="button"
                onClick={() => setSheetMode('location')}
                className="inline-flex items-center gap-0.5 font-semibold text-[#111827] underline underline-offset-4 decoration-[#111827]/75 cursor-pointer hover:text-[#1769c7]"
              >
                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.3]" />
                <span>{localityName}.</span>
              </button>
            </p>
            <p className="text-[16px] font-medium text-[#111827] leading-snug flex items-center justify-center gap-1.5">
              <span>There are</span>
              <Bus className="w-4 h-4 text-[#111827] shrink-0" />
              <button
                type="button"
                onClick={() => setSheetMode('nearby')}
                className="inline-flex items-center gap-0.5 font-semibold text-[#111827] underline underline-offset-4 decoration-[#111827]/75 cursor-pointer hover:text-[#1769c7]"
              >
                <span>{nearbyBusCount} buses</span>
                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.3]" />
              </button>
              <span>around you.</span>
            </p>
          </div>
        ) : sheetMode === 'nearby' && !searchFocused ? (
          <div className="mb-4 max-h-[195px] overflow-y-auto no-scrollbar space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-[13.5px] font-bold text-slate-900">
                Buses around {localityName}
              </h4>
              <button
                type="button"
                onClick={() => setSheetMode('summary')}
                className="text-[12px] font-semibold text-[#0066cc] cursor-pointer"
              >
                Minimize
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {trackedRoutes.map((route) => {
                const etas = getEtasForRoute(route.routeNo);
                return (
                  <button
                    key={route.key}
                    type="button"
                    onClick={() => selectAndPlotRoute(route.routeNo)}
                    className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="min-w-[56px] py-1 px-2 rounded-lg bg-[#f3e8f6] text-[#5c3069] text-[12px] font-bold text-center">
                        {route.routeNo}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold text-slate-900 truncate">
                          {route.source} → {route.destination}
                        </p>
                        <p className="text-[10.5px] text-[#70757a] truncate">
                          {route.stops.length} stops · {route.distanceText || 'Google Road Route'}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11.5px] font-bold text-[#0f7b45] tabular-nums shrink-0">
                      {etas[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : sheetMode === 'route' && activeRouteObj && !searchFocused ? (
          <div className="mb-4 max-h-[205px] overflow-y-auto no-scrollbar space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h4 className="text-[14px] font-bold text-slate-900 flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: activeRouteObj.color }}
                  />
                  <span>Bus {activeRouteObj.routeNo}</span>
                  {selectedBus && (
                    <span className="text-[11px] font-mono font-semibold text-[#0f7b45] tabular-nums">
                      {selectedBus.speed} km/h
                    </span>
                  )}
                  {routingBusy && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0066cc]" />
                  )}
                </h4>
                <p className="text-[12px] text-[#70757a] truncate mt-0.5">
                  {activeRouteRev
                    ? `${activeRouteObj.destination} → ${activeRouteObj.source}`
                    : `${activeRouteObj.source} → ${activeRouteObj.destination}`}
                  {activeRouteObj.distanceText && activeRouteObj.durationText
                    ? ` · ${activeRouteObj.distanceText} (${activeRouteObj.durationText})`
                    : ''}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setRouteReversed((prev) => ({
                      ...prev,
                      [activeRouteObj.key]: !prev[activeRouteObj.key],
                    }))
                  }
                  aria-label="Reverse route direction"
                  className="w-8 h-8 rounded-full bg-[#f4f5f7] text-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRouteKey(null);
                    setSelectedBusId(null);
                    setSheetMode('summary');
                  }}
                  className="text-[12px] font-semibold text-[#0066cc] px-1 cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {activeRouteStops.map((s, idx) => (
                <React.Fragment key={`${s.name}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => panToPoint(s.lat, s.lng, 15)}
                    className="shrink-0 text-[11px] font-semibold text-slate-800 bg-[#f4f5f7] hover:bg-slate-200 px-2.5 py-1 rounded-full cursor-pointer whitespace-nowrap"
                  >
                    {s.name}
                  </button>
                  {idx < activeRouteStops.length - 1 && (
                    <span className="text-slate-300 text-xs shrink-0">→</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        ) : sheetMode === 'stop' && selectedStopInfo && !searchFocused ? (
          <div className="mb-4 max-h-[195px] overflow-y-auto no-scrollbar space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h4 className="text-[14px] font-bold text-slate-900 flex items-center gap-1.5 truncate">
                  <MapPin className="w-4 h-4 text-[#ea4b51] shrink-0" />
                  <span className="truncate">{selectedStopInfo.name}</span>
                </h4>
                <p className="text-[11px] text-[#70757a] tabular-nums mt-0.5">
                  {formatDistance(
                    haversineKm(
                      activeCenter.lat,
                      activeCenter.lng,
                      selectedStopInfo.lat,
                      selectedStopInfo.lng
                    )
                  )}{' '}
                  away · {selectedStopInfo.source === 'google' ? 'Google Places stop' : 'MTC stop'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedStopInfo(null);
                  setSheetMode('summary');
                }}
                className="text-[12px] font-semibold text-[#0066cc] cursor-pointer shrink-0"
              >
                Done
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {getRoutesPassingStop(selectedStopInfo.name, 10).map((rn) => (
                <button
                  key={rn}
                  type="button"
                  onClick={() => selectAndPlotRoute(rn)}
                  className="min-h-[32px] px-3 rounded-lg bg-[#f3e8f6] text-[#5c3069] text-[12px] font-bold cursor-pointer"
                >
                  {rn}
                </button>
              ))}
            </div>
          </div>
        ) : sheetMode === 'location' && !searchFocused ? (
          <div className="mb-4 max-h-[195px] overflow-y-auto no-scrollbar space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-[13.5px] font-bold text-slate-900">Your Location</h4>
              <button
                type="button"
                onClick={() => setSheetMode('summary')}
                className="text-[12px] font-semibold text-[#0066cc] cursor-pointer"
              >
                Done
              </button>
            </div>
            <button
              type="button"
              onClick={handleRecenterGps}
              className="w-full min-h-[38px] px-3 rounded-xl bg-blue-50 text-[#1769c7] text-[12.5px] font-bold flex items-center gap-2 cursor-pointer"
            >
              <LocateFixed className="w-4 h-4" />
              <span>
                {locationStatus === 'active'
                  ? `Live GPS active (±${userCoords?.accuracy || 0}m)`
                  : locationStatus === 'locating'
                    ? 'Locating your GPS...'
                    : 'Use my live mobile / browser GPS'}
              </span>
            </button>
            {locationError && (
              <p className="text-[11px] text-[#c26a0d] leading-snug">{locationError}</p>
            )}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                'Sithalapakkam',
                'Perumbakkam',
                'Medavakkam',
                'Vengaivasal',
                'Velachery',
                'West Tambaram',
                'East Tambaram',
                'Sholinganallur',
              ].map((area) => (
                <button
                  key={area}
                  type="button"
                  onClick={() => {
                    const stop = getStopCoordinates(area);
                    if (stop) {
                      setManualAnchor(stop);
                      panToPoint(stop.lat, stop.lng, 14);
                      setSheetMode('summary');
                    }
                  }}
                  className={`min-h-[32px] px-3 rounded-full text-[11.5px] font-semibold cursor-pointer ${
                    localityName.toLowerCase().includes(area.toLowerCase())
                      ? 'bg-slate-900 text-white'
                      : 'bg-[#f4f5f7] text-slate-700'
                  }`}
                >
                  {area}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* Search Results Drawer when typing */}
        {searchFocused && hasSearchHits && (
          <div className="mb-3 max-h-[205px] overflow-y-auto no-scrollbar divide-y divide-slate-100 border border-slate-100 rounded-2xl">
            {searchResults.pinned.map((rn) => (
              <button
                key={`pin-${rn}`}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setSearchQuery(rn);
                  selectAndPlotRoute(rn);
                }}
                className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-left hover:bg-slate-50 cursor-pointer"
              >
                <span className="min-w-[54px] px-2 py-1 rounded-lg bg-[#f3e8f6] text-[#5c3069] text-[11.5px] font-bold text-center">
                  {rn}
                </span>
                <span className="text-[12.5px] font-semibold text-slate-900 truncate">
                  South Chennai Route · Google road route
                </span>
              </button>
            ))}
            {searchResults.stops.map((stop) => (
              <button
                key={`st-${stop.name}`}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setSearchQuery(stop.name);
                  setSearchFocused(false);
                  setManualAnchor(stop);
                  setSelectedStopInfo({ ...stop, source: 'mtc' });
                  setSheetMode('stop');
                  panToPoint(stop.lat, stop.lng, 15);
                }}
                className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-left hover:bg-slate-50 cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-[#1769c7] shrink-0" />
                <span className="text-[12.5px] font-semibold text-slate-900 truncate">
                  {stop.name}
                </span>
              </button>
            ))}
            {searchResults.routes.map((route) => (
              <button
                key={route.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setSearchQuery(route.routeNo);
                  selectAndPlotRoute(route.routeNo, route);
                }}
                className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-left hover:bg-slate-50 cursor-pointer"
              >
                <span className="min-w-[54px] px-2 py-1 rounded-lg bg-[#f4f5f7] text-slate-900 text-[11.5px] font-bold text-center shrink-0">
                  {route.routeNo}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-semibold text-slate-900 truncate">
                    {route.origin} → {route.destination}
                  </span>
                  <span className="block text-[10.5px] text-[#70757a]">
                    {ROUTE_CATEGORY_LABELS[route.category]} · {route.via.length + 2} stops
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Iconic Vivid Gradient Search Pill */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (searchResults.pinned[0]) selectAndPlotRoute(searchResults.pinned[0]);
            else if (searchResults.routes[0])
              selectAndPlotRoute(searchResults.routes[0].routeNo, searchResults.routes[0]);
            else if (searchResults.stops[0]) {
              const s = searchResults.stops[0];
              setManualAnchor(s);
              setSelectedStopInfo({ ...s, source: 'mtc' });
              setSheetMode('stop');
              setSearchFocused(false);
              panToPoint(s.lat, s.lng, 15);
            }
          }}
          className="h-[52px] rounded-full bg-gradient-to-r from-[#df16f2] via-[#ff1e42] to-[#ff5a0e] px-5 flex items-center justify-between gap-3 shadow-[0_8px_22px_rgba(255,30,66,0.28)] shrink-0"
        >
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchFocused(true);
            }}
            placeholder='Search "Bus / Stops"'
            aria-label="Search buses or stops"
            className="w-full bg-transparent text-white placeholder:text-white/95 font-medium text-[16px] focus:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchFocused(false);
              }}
              aria-label="Clear search"
              className="text-white/90 hover:text-white p-1 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="submit"
              aria-label="Search"
              className="text-white p-1 cursor-pointer shrink-0"
            >
              <Search className="w-[22px] h-[22px] stroke-[2.2]" />
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
