import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowUpDown,
  ArrowUpRight,
  Bus,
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
import {
  RealOsmBusStop,
  fetchLocalityName,
  fetchNearbyOsmStops,
  fetchRoadRouteGeometry,
} from '../services/osmTransit';
import { LocationStatus, UserGpsCoords } from '../hooks/useUserLocation';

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
  roadCoords: [number, number][]; // Real road-snapped coords via OSRM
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

// Default Chennai One South Chennai center (Sithalapakkam) until live GPS locks
const DEFAULT_AREA_CENTER: [number, number] = [12.8859, 80.1866];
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
    roadCoords: stops.map((s) => [s.lat, s.lng]),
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
    roadCoords: stops.map((s) => [s.lat, s.lng]),
    categoryLabel: ROUTE_CATEGORY_LABELS[route.category],
    notes: route.notes,
  };
}

/** Pick the most relevant routes around a given lat/lng (Sithalapakkam/Perumbakkam default gets 51B, 105A, M51V, 99, 95) */
function buildSeedRoutesNear(lat: number, lng: number): TrackedRoute[] {
  const nearest = findNearestStops(lat, lng, 3);
  const routeNos = new Set<string>();

  for (const s of nearest) {
    s.routes.slice(0, 3).forEach((rn) => routeNos.add(rn));
  }

  // Ensure crisp iconic routes exist if near South Chennai
  if (haversineKm(lat, lng, 12.8859, 80.1866) < 8) {
    ['51B', '105A', '99', '95'].forEach((rn) => routeNos.add(rn));
  } else if (routeNos.size === 0) {
    ['21G', '102', '19B', '570'].forEach((rn) => routeNos.add(rn));
  }

  const built: TrackedRoute[] = [];
  for (const rn of [...routeNos].slice(0, 5)) {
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

/** Find the index along a route polyline closest to a reference [lat, lng] */
function closestCoordIndex(coords: [number, number][], lat: number, lng: number): number {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < coords.length; i++) {
    const d = haversineKm(lat, lng, coords[i][0], coords[i][1]);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/** Compute heading angle (degrees, 0 = North, clockwise) between two lat/lng points */
function computeBearingDeg(a: [number, number], b: [number, number]): number {
  const dLat = b[0] - a[0];
  const dLng = (b[1] - a[1]) * Math.cos(((a[0] + b[0]) * Math.PI) / 360);
  return (Math.atan2(dLng, dLat) * 180) / Math.PI;
}

/** Exact top-down lavender bus roof SVG + directional blue arrow + floating route label badge (matching screenshot) */
function createLavenderBusIcon(routeNo: string, headingDeg: number, isSelected: boolean) {
  const scale = isSelected ? 1.14 : 1;
  return L.divIcon({
    className: 'chennai-one-bus-icon',
    html: `<div style="position:relative;width:86px;height:78px;pointer-events:auto;transform:scale(${scale});transition:transform 0.2s ease;">
      <!-- Floating white route pill badge above bus -->
      <div style="
        position:absolute;left:50%;top:0;transform:translateX(-50%);
        display:inline-flex;align-items:center;gap:4px;
        background:#ffffff;color:#111827;
        padding:3px 7px;border-radius:8px;
        border:1px solid ${isSelected ? '#1a73e8' : 'rgba(15,23,42,0.12)'};
        box-shadow:0 3px 10px rgba(15,23,42,0.16);
        font:700 11.5px/1 system-ui, -apple-system, sans-serif;
        white-space:nowrap;
      ">
        <span style="display:inline-block;width:9px;height:8px;border-radius:2px;background:#334155;position:relative;">
          <span style="position:absolute;inset:1.5px 1.5px 3px 1.5px;background:#f8fafc;border-radius:1px;"></span>
        </span>
        <span>${routeNo}</span>
      </div>
      <!-- Rotated top-down lavender bus + blue heading triangle -->
      <div style="position:absolute;left:50%;top:46px;width:44px;height:52px;transform:translate(-50%,-50%) rotate(${headingDeg.toFixed(1)}deg);">
        <!-- Blue directional arrow pointing forward (up in SVG space) -->
        <svg viewBox="0 0 24 14" style="position:absolute;left:50%;top:-1px;width:14px;height:9px;transform:translateX(-50%);filter:drop-shadow(0 1px 2px rgba(26,115,232,0.35));">
          <path d="M12 1 L22 13 L2 13 Z" fill="#1a73e8" />
        </svg>
        <!-- Top-down lavender bus body -->
        <svg viewBox="0 0 28 48" style="position:absolute;left:50%;top:10px;width:21px;height:36px;transform:translateX(-50%);filter:drop-shadow(0 4px 7px rgba(15,23,42,0.28));">
          <rect x="2" y="1" width="24" height="46" rx="5" fill="#d9b4e2" stroke="#7e4f8c" stroke-width="1.2" />
          <rect x="4" y="4" width="20" height="6" rx="2" fill="#2d2638" />
          <rect x="4.5" y="12" width="19" height="26" rx="2.5" fill="#e7cbed" stroke="#b98ec4" stroke-width="0.9" />
          <rect x="5" y="41" width="18" height="3.5" rx="1.5" fill="#3a2f47" opacity="0.85" />
          <line x1="1" y1="10" x2="2.5" y2="10" stroke="#7e4f8c" stroke-width="1.6" stroke-linecap="round" />
          <line x1="25.5" y1="10" x2="27" y2="10" stroke="#7e4f8c" stroke-width="1.6" stroke-linecap="round" />
        </svg>
      </div>
    </div>`,
    iconSize: [86, 78],
    iconAnchor: [43, 46],
  });
}

/** Iconic blue teardrop pin with white walking person icon (matching screenshot) */
function createWalkingUserPinIcon() {
  return L.divIcon({
    className: 'chennai-one-user-pin',
    html: `<div style="position:relative;width:44px;height:54px;display:flex;flex-direction:column;align-items:center;">
      <svg viewBox="0 0 44 50" width="42" height="48" style="filter:drop-shadow(0 4px 8px rgba(26,115,232,0.38));">
        <path d="M22 2 C11.5 2 3 10.2 3 20.4 C3 33.4 22 47 22 47 C22 47 41 33.4 41 20.4 C41 10.2 32.5 2 22 2 Z" fill="#1769c7" stroke="#ffffff" stroke-width="2" />
        <!-- Crisp white walking person glyph -->
        <circle cx="24" cy="11.5" r="2.7" fill="#ffffff" />
        <path d="M23 15.5 L19.5 18 L18.2 21.5 M23 15.5 L25.5 20 L28.5 21.2 M22.5 16 L21.2 22.8 L17.8 29.8 M21.2 22.8 L25 26.5 L26.2 31.2" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span style="width:7px;height:3.5px;border-radius:999px;background:#1769c7;opacity:0.85;margin-top:-2px;"></span>
    </div>`,
    iconSize: [44, 54],
    iconAnchor: [22, 50],
  });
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
  const [showStops, setShowStops] = useState(false); // OFF by default matching screenshot
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [sheetMode, setSheetMode] = useState<'summary' | 'nearby' | 'route' | 'stop' | 'location'>(
    'summary'
  );
  const [localityName, setLocalityName] = useState<string>('Sithalapakkam');
  const [osmStops, setOsmStops] = useState<RealOsmBusStop[]>([]);
  const [loadingStops, setLoadingStops] = useState(false);
  const [routingBusy, setRoutingBusy] = useState(false);

  const [manualAnchor, setManualAnchor] = useState<StopCoord | null>(null);
  const activeCenter = useMemo<[number, number]>(() => {
    if (manualAnchor) return [manualAnchor.lat, manualAnchor.lng];
    if (userCoords) return [userCoords.lat, userCoords.lng];
    return DEFAULT_AREA_CENTER;
  }, [manualAnchor, userCoords]);

  const [trackedRoutes, setTrackedRoutes] = useState<TrackedRoute[]>(() =>
    buildSeedRoutesNear(DEFAULT_AREA_CENTER[0], DEFAULT_AREA_CENTER[1])
  );
  const [buses, setBuses] = useState<LiveBusUnit[]>(() => {
    const seeded = buildSeedRoutesNear(DEFAULT_AREA_CENTER[0], DEFAULT_AREA_CENTER[1]);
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
    source: 'osm' | 'mtc';
  } | null>(null);
  const [routeReversed, setRouteReversed] = useState<Record<string, boolean>>({});
  const [didAutoSnapGps, setDidAutoSnapGps] = useState(false);

  const mapDivRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const radarLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const stopsLayerRef = useRef<L.LayerGroup | null>(null);
  const busLayerRef = useRef<L.LayerGroup | null>(null);
  const fetchedRoadKeysRef = useRef<Set<string>>(new Set());

  // Initialize crisp full-bleed OpenStreetMap (Tamil + English labels matching Chennai One)
  useEffect(() => {
    if (!mapDivRef.current || mapRef.current) return;

    const map = L.map(mapDivRef.current, {
      center: activeCenter,
      zoom: 14,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
      className: 'chennai-one-light-tiles',
    }).addTo(map);

    map.attributionControl.setPrefix('');
    map.attributionControl.setPosition('bottomleft');

    radarLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    stopsLayerRef.current = L.layerGroup().addTo(map);
    busLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    setTimeout(() => map.invalidateSize(), 160);

    return () => {
      map.remove();
      mapRef.current = null;
      radarLayerRef.current = null;
      routeLayerRef.current = null;
      stopsLayerRef.current = null;
      busLayerRef.current = null;
    };
  }, []);

  // Snap to real GPS coordinates once locked + reverse geocode actual locality name
  useEffect(() => {
    if (!userCoords) return;
    if (!didAutoSnapGps && mapRef.current && !manualAnchor) {
      mapRef.current.setView([userCoords.lat, userCoords.lng], 14, { animate: true });
      setDidAutoSnapGps(true);
    }
    fetchLocalityName(userCoords.lat, userCoords.lng).then((name) => {
      if (name && !manualAnchor) {
        setLocalityName(name);
      }
    });
  }, [userCoords, didAutoSnapGps, manualAnchor]);

  // Keep locality name in sync when user manually picks a Chennai area
  useEffect(() => {
    if (manualAnchor) {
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
      fetchedRoadKeysRef.current.clear();
    }
  }, [manualAnchor]);

  // Upgrade every tracked route polyline to REAL road-following OSRM geometry!
  useEffect(() => {
    let cancelled = false;

    trackedRoutes.forEach((route) => {
      if (fetchedRoadKeysRef.current.has(route.key) || route.stops.length < 2) return;
      fetchedRoadKeysRef.current.add(route.key);

      if (selectedRouteKey === route.key) setRoutingBusy(true);
      fetchRoadRouteGeometry(route.key, route.stops)
        .then((geometry) => {
          if (cancelled || !geometry || geometry.length < 2) return;
          const anchorIdx = closestCoordIndex(geometry, activeCenter[0], activeCenter[1]);
          setTrackedRoutes((prev) =>
            prev.map((r) => (r.key === route.key ? { ...r, roadCoords: geometry } : r))
          );
          setBuses((prev) =>
            prev.map((b, idx) =>
              b.routeKey === route.key
                ? {
                    ...b,
                    coordIndex: Math.min(
                      geometry.length - 1,
                      Math.max(0, anchorIdx + ((idx % 2 === 0 ? 1 : -1) * 4))
                    ),
                  }
                : b
            )
          );
        })
        .finally(() => {
          if (!cancelled && selectedRouteKey === route.key) setRoutingBusy(false);
        });
    });

    return () => {
      cancelled = true;
    };
  }, [trackedRoutes, activeCenter, selectedRouteKey]);

  // Fetch REAL road-level bus stops from OpenStreetMap Overpass API when Stops toggle is turned ON
  useEffect(() => {
    if (!showStops) {
      setOsmStops([]);
      return;
    }
    let cancelled = false;
    setLoadingStops(true);
    fetchNearbyOsmStops(activeCenter[0], activeCenter[1], 2000)
      .then((stops) => {
        if (cancelled) return;
        if (stops.length > 0) {
          setOsmStops(stops);
        } else {
          // Graceful fallback to verified static stops if Overpass is temporarily unreachable
          const fallback = findNearestStops(activeCenter[0], activeCenter[1], 14).map((s) => ({
            id: `static-${s.name}`,
            name: s.name,
            lat: s.lat,
            lng: s.lng,
            source: 'osm' as const,
          }));
          setOsmStops(fallback);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingStops(false);
      });

    return () => {
      cancelled = true;
    };
  }, [showStops, activeCenter]);

  // Smoothly move buses along REAL road-snapped coordinates
  useEffect(() => {
    const timer = setInterval(() => {
      setBuses((prev) =>
        prev.map((bus) => {
          const route = trackedRoutes.find((r) => r.key === bus.routeKey);
          if (!route || route.roadCoords.length < 2) return bus;
          const maxIdx = route.roadCoords.length - 1;
          // Move proportionally to polyline density so speed looks natural on both short & long routes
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
    }, 1600);
    return () => clearInterval(timer);
  }, [trackedRoutes]);

  // Helper: Select & road-route ANY of the 699 MTC routes + 4 pinned corridors
  const selectAndPlotRoute = (routeNo: string, catalogRoute?: MtcCatalogRoute) => {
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
      if (mapRef.current && target.stops.length >= 2) {
        const bounds = L.latLngBounds(target.stops.map((s) => [s.lat, s.lng] as [number, number]));
        mapRef.current.fitBounds(bounds, { padding: [60, 100], maxZoom: 14, animate: true });
      }
    }
  };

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
        mapRef.current?.setView([stop.lat, stop.lng], 15, { animate: true });
      }
    } else if (initialQuery) {
      setSearchQuery(initialQuery);
      setSearchFocused(true);
    }
    onConsumeInitial?.();
  }, [initialQuery, initialRouteNo, initialStopName]);

  // 1. Render Blue Radar Ring + Iconic Blue Walking Person Pin
  useEffect(() => {
    const layer = radarLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    // Soft blue translucent radar circle around user GPS / active area
    L.circle(activeCenter, {
      radius: RADAR_RADIUS_M,
      color: '#2563eb',
      weight: 1,
      opacity: 0.25,
      fillColor: '#3b82f6',
      fillOpacity: 0.12,
      interactive: false,
    }).addTo(layer);

    L.marker(activeCenter, {
      icon: createWalkingUserPinIcon(),
      zIndexOffset: 900,
    })
      .on('click', () => setSheetMode('location'))
      .addTo(layer);
  }, [activeCenter]);

  // 2. Render Selected Route's Real Road-Snapped Polyline & Stop Dots
  useEffect(() => {
    const layer = routeLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (!selectedRouteKey) return;
    const route = trackedRoutes.find((r) => r.key === selectedRouteKey);
    if (!route || route.roadCoords.length < 2) return;

    // Crisp outer white halo + road-hugging polyline
    L.polyline(route.roadCoords, {
      color: '#ffffff',
      weight: 8,
      opacity: 0.9,
      lineJoin: 'round',
      lineCap: 'round',
    }).addTo(layer);

    L.polyline(route.roadCoords, {
      color: route.color,
      weight: 5,
      opacity: 0.92,
      lineJoin: 'round',
      lineCap: 'round',
    }).addTo(layer);

    route.stops.forEach((s, idx) => {
      const isEnd = idx === 0 || idx === route.stops.length - 1;
      L.circleMarker([s.lat, s.lng], {
        radius: isEnd ? 6.5 : 4.5,
        fillColor: isEnd ? route.color : '#ffffff',
        color: isEnd ? '#ffffff' : route.color,
        weight: 2.5,
        fillOpacity: 1,
      })
        .bindTooltip(s.name, { direction: 'top', offset: [0, -6] })
        .addTo(layer);
    });
  }, [selectedRouteKey, trackedRoutes]);

  // 3. Render Real OSM Bus Stops ONLY when top-left "Stops" toggle is ON
  useEffect(() => {
    const layer = stopsLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showStops) return;

    osmStops.forEach((stop) => {
      const isPicked = selectedStopInfo?.name === stop.name;
      const stopIcon = L.divIcon({
        className: 'osm-bus-stop-pin',
        html: `<div style="
          display:flex;align-items:center;justify-content:center;
          width:${isPicked ? 24 : 18}px;height:${isPicked ? 24 : 18}px;
          border-radius:999px;
          background:${isPicked ? '#ea4b51' : '#ffffff'};
          border:2px solid ${isPicked ? '#ffffff' : '#1769c7'};
          box-shadow:0 2px 6px rgba(15,23,42,0.28);
          color:${isPicked ? '#ffffff' : '#1769c7'};
          font:800 ${isPicked ? 11 : 9}px/1 system-ui, sans-serif;
        ">B</div>`,
        iconSize: [isPicked ? 24 : 18, isPicked ? 24 : 18],
        iconAnchor: [isPicked ? 12 : 9, isPicked ? 12 : 9],
      });

      L.marker([stop.lat, stop.lng], { icon: stopIcon, zIndexOffset: isPicked ? 800 : 200 })
        .bindTooltip(
          `${stop.name} · ${formatDistance(haversineKm(activeCenter[0], activeCenter[1], stop.lat, stop.lng))}`,
          { direction: 'top', offset: [0, -8] }
        )
        .on('click', () => {
          setSelectedStopInfo({ name: stop.name, lat: stop.lat, lng: stop.lng, source: 'osm' });
          setSelectedRouteKey(null);
          setSelectedBusId(null);
          setSheetMode('stop');
        })
        .addTo(layer);
    });
  }, [showStops, osmStops, selectedStopInfo, activeCenter]);

  // 4. Render Top-Down Lavender 3D Buses with Exact Road Heading & Blue Arrow
  useEffect(() => {
    const layer = busLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    buses.forEach((bus) => {
      if (selectedRouteKey && bus.routeKey !== selectedRouteKey) return;
      const route = trackedRoutes.find((r) => r.key === bus.routeKey);
      if (!route || route.roadCoords.length < 2) return;

      const idx = Math.min(route.roadCoords.length - 1, Math.max(0, bus.coordIndex));
      const nextIdx = Math.min(
        route.roadCoords.length - 1,
        Math.max(0, idx + bus.direction)
      );
      const pos = route.roadCoords[idx];
      const nextPos = idx === nextIdx ? route.roadCoords[Math.max(0, idx - 1)] : route.roadCoords[nextIdx];
      const heading = computeBearingDeg(pos, nextPos);
      const isSelected = selectedBusId === bus.id;

      L.marker(pos, {
        icon: createLavenderBusIcon(bus.routeNo, heading, isSelected),
        zIndexOffset: isSelected ? 950 : 600,
      })
        .on('click', () => {
          setSelectedBusId(bus.id);
          setSelectedRouteKey(bus.routeKey);
          setSelectedStopInfo(null);
          setSheetMode('route');
          mapRef.current?.panTo(pos, { animate: true });
        })
        .addTo(layer);
    });
  }, [buses, trackedRoutes, selectedRouteKey, selectedBusId]);

  const handleRecenterGps = () => {
    setManualAnchor(null);
    setSelectedRouteKey(null);
    setSelectedBusId(null);
    setSelectedStopInfo(null);
    setSheetMode('summary');
    if (userCoords && mapRef.current) {
      mapRef.current.setView([userCoords.lat, userCoords.lng], 14, { animate: true });
    } else {
      onRequestLocation();
    }
  };

  // Real-time search across all 699 MTC routes + 4 pinned corridors + verified stops
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { pinned: [] as string[], stops: [] as StopCoord[], routes: [] as MtcCatalogRoute[] };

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
      {/* Inline subtle pastel tile tuning so OSM matches the exact airy Chennai One map look */}
      <style>{`
        .chennai-one-light-tiles {
          filter: saturate(0.88) brightness(1.04) contrast(0.96);
        }
        .leaflet-control-attribution {
          font-size: 9px !important;
          background: rgba(255,255,255,0.75) !important;
          padding: 1px 5px !important;
          border-radius: 6px !important;
          margin-bottom: 242px !important;
          margin-left: 6px !important;
        }
      `}</style>

      {/* FULL-BLEED INTERACTIVE MAP */}
      <div ref={mapDivRef} className="absolute inset-0 z-0" />

      {/* TOP-LEFT FLOATING DARK "Stops" TOGGLE PILL (Exact match to screenshot) */}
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

      {/* TOP-RIGHT FLOATING WHITE CIRCULAR CLOSE BUTTON (Exact match to screenshot) */}
      <button
        type="button"
        onClick={() => (onClose ? onClose() : setSheetMode('summary'))}
        aria-label="Close tracker map"
        className="absolute top-3.5 right-4 z-[450] w-[42px] h-[42px] rounded-full bg-white text-[#111827] shadow-[0_6px_18px_rgba(15,23,42,0.18)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
      >
        <X className="w-5 h-5 stroke-[2.2]" />
      </button>

      {/* BOTTOM-RIGHT FLOATING GPS RECENTER BUTTON (Exact match to screenshot) */}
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

      {/* === WHITE ROUNDED BOTTOM SHEET (Exact match to screenshot!) === */}
      <div className="absolute inset-x-0 bottom-0 z-[460] bg-white rounded-t-[28px] shadow-[0_-10px_34px_rgba(15,23,42,0.14)] px-5 pt-2.5 pb-[100px] flex flex-col">
        {/* Grab Handle */}
        <button
          type="button"
          onClick={() => setSheetMode((m) => (m === 'summary' ? 'nearby' : 'summary'))}
          aria-label="Toggle nearby buses sheet"
          className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-3.5 cursor-pointer shrink-0"
        />

        {/* Dynamic Sheet Body above the iconic gradient search bar */}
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
                          {route.stops.length} stops · Road route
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
                    onClick={() => mapRef.current?.setView([s.lat, s.lng], 15, { animate: true })}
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
                      activeCenter[0],
                      activeCenter[1],
                      selectedStopInfo.lat,
                      selectedStopInfo.lng
                    )
                  )}{' '}
                  away · Verified map stop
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
              {['Sithalapakkam', 'Perumbakkam', 'Medavakkam', 'Vengaivasal', 'Velachery', 'West Tambaram', 'East Tambaram', 'Sholinganallur'].map(
                (area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => {
                      const stop = getStopCoordinates(area);
                      if (stop) {
                        setManualAnchor(stop);
                        mapRef.current?.setView([stop.lat, stop.lng], 14, { animate: true });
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
                )
              )}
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
                  South Chennai Route · Road-snapped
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
                  mapRef.current?.setView([stop.lat, stop.lng], 15, { animate: true });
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

        {/* Iconic Vivid Gradient Search Pill (Exact match to screenshot) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (searchResults.pinned[0]) selectAndPlotRoute(searchResults.pinned[0]);
            else if (searchResults.routes[0]) selectAndPlotRoute(searchResults.routes[0].routeNo, searchResults.routes[0]);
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
