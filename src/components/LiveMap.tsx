import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowUpDown,
  Bus,
  Crosshair,
  LocateFixed,
  Loader2,
  MapPin,
  Navigation,
  Radio,
  Search,
  X,
} from 'lucide-react';
import { MapMode } from '../types';
import {
  ALL_MTC_ROUTES,
  MtcCatalogRoute,
  PINNED_CORRIDORS,
  ROUTE_CATEGORY_LABELS,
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

interface LiveMapProps {
  userCoords: UserGpsCoords | null;
  locationStatus: LocationStatus;
  locationError: string | null;
  onRequestLocation: () => void;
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
  categoryLabel: string;
  notes?: string;
}

interface LiveBusUnit {
  id: string;
  routeKey: string;
  routeNo: string;
  segmentIndex: number;
  progress: number;
  direction: 1 | -1;
  speed: number;
  status: 'On Time' | 'Crowded' | 'Delayed';
}

const CHENNAI_CENTER: [number, number] = [12.9716, 80.2015];
const ROUTE_PALETTE = [
  '#e11d48',
  '#2563eb',
  '#059669',
  '#d97706',
  '#7c3aed',
  '#0891b2',
  '#db2777',
  '#4f46e5',
];

const TILE_LAYERS: Record<MapMode, { url: string; attribution: string; maxZoom: number }> = {
  standard: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap',
    maxZoom: 19,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri',
    maxZoom: 18,
  },
  terrain: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenTopoMap',
    maxZoom: 17,
  },
};

const QUICK_ROUTES = ['51B', '99', '95', '579A', '21G', '102', '19B', '570'];

const PINNED_DEFAULT_COLORS: Record<string, string> = {
  '51B': '#7c3aed',
  '99': '#e11d48',
  '95': '#0891b2',
  '579A': '#db2777',
};

function getColorForRoute(routeNo: string, idx = 0): string {
  if (PINNED_DEFAULT_COLORS[routeNo]) return PINNED_DEFAULT_COLORS[routeNo];
  const hash = routeNo.split('').reduce((acc, c) => acc + c.charCodeAt(0), idx);
  return ROUTE_PALETTE[hash % ROUTE_PALETTE.length];
}

function buildPinnedTrackedRoute(busNo: string): TrackedRoute | null {
  const corridor = PINNED_CORRIDORS.find((c) => c.busNumbers.includes(busNo));
  if (!corridor) return null;
  const fromCoord = getStopCoordinates(corridor.from);
  const toCoord = getStopCoordinates(corridor.to);
  if (!fromCoord || !toCoord) return null;

  // Include authentic intermediate hubs for key South Chennai corridors
  let rawStops: string[] = [corridor.from, corridor.to];
  if (corridor.id === 'medavakkam-west-tambaram') {
    rawStops = ['Medavakkam', 'Sembakkam', 'Selaiyur', 'East Tambaram', 'West Tambaram'];
  } else if (corridor.id === 'medavakkam-east-tambaram') {
    rawStops = ['Medavakkam', 'Sembakkam', 'Selaiyur', 'East Tambaram'];
  } else if (corridor.id === 'west-tambaram-mannivakkam') {
    rawStops = ['West Tambaram', 'Mudichur', 'Mannivakkam'];
  }

  const stops: PlottedStop[] = rawStops
    .map((name) => {
      const c = getStopCoordinates(name);
      return c ? { name, lat: c.lat, lng: c.lng, isExact: true } : null;
    })
    .filter((s): s is PlottedStop => s !== null);

  if (corridor.defaultReversed) {
    stops.reverse();
  }

  return {
    key: `pinned-${busNo}`,
    routeNo: busNo,
    source: stops[0]?.name || corridor.from,
    destination: stops[stops.length - 1]?.name || corridor.to,
    color: getColorForRoute(busNo),
    stops,
    categoryLabel: 'Pinned Route',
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
    categoryLabel: ROUTE_CATEGORY_LABELS[route.category],
    notes: route.notes,
  };
}

function buildDefaultTrackedRoutes(): TrackedRoute[] {
  const list: TrackedRoute[] = [];
  const seeded = [
    { key: 'pinned', no: '51B' },
    { key: 'pinned', no: '99' },
    { key: 'pinned', no: '95' },
    { key: 'catalog', no: '21G' },
    { key: 'catalog', no: '102' },
    { key: 'catalog', no: '19B' },
    { key: 'catalog', no: '570' },
  ];

  for (const item of seeded) {
    if (item.key === 'pinned') {
      const tr = buildPinnedTrackedRoute(item.no);
      if (tr) list.push(tr);
    } else {
      const cat = ALL_MTC_ROUTES.find((r) => r.routeNo === item.no && r.category === 'regular');
      if (cat) {
        const tr = buildCatalogTrackedRoute(cat);
        if (tr) list.push(tr);
      }
    }
  }
  return list;
}

function spawnBusesForRoutes(routes: TrackedRoute[]): LiveBusUnit[] {
  const units: LiveBusUnit[] = [];
  const statuses: LiveBusUnit['status'][] = ['On Time', 'On Time', 'Crowded', 'Delayed'];

  routes.forEach((route, rIdx) => {
    if (route.stops.length < 2) return;
    const maxSeg = route.stops.length - 2;
    const count = route.stops.length >= 5 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const seg = Math.min(maxSeg, Math.floor(((i + 0.3) * (maxSeg + 1)) / count));
      units.push({
        id: `${route.key}-bus-${i}`,
        routeKey: route.key,
        routeNo: route.routeNo,
        segmentIndex: seg,
        progress: (i * 0.43 + rIdx * 0.17) % 0.85,
        direction: i % 2 === 0 ? 1 : -1,
        speed: 24 + ((rIdx * 7 + i * 11) % 18),
        status: statuses[(rIdx + i) % statuses.length],
      });
    }
  });
  return units;
}

export default function LiveMap({
  userCoords,
  locationStatus,
  locationError,
  onRequestLocation,
  initialQuery,
  initialRouteNo,
  initialStopName,
  onConsumeInitial,
}: LiveMapProps) {
  const [mapMode, setMapMode] = useState<MapMode>('standard');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const [trackedRoutes, setTrackedRoutes] = useState<TrackedRoute[]>(() => buildDefaultTrackedRoutes());
  const [buses, setBuses] = useState<LiveBusUnit[]>(() => spawnBusesForRoutes(buildDefaultTrackedRoutes()));
  const [selectedRouteKey, setSelectedRouteKey] = useState<string | null>(null);
  const [selectedBusId, setSelectedBusId] = useState<string | null>(null);
  const [selectedStop, setSelectedStop] = useState<StopCoord | null>(null);
  const [routeReversed, setRouteReversed] = useState<Record<string, boolean>>({});
  const [didAutoCenterGps, setDidAutoCenterGps] = useState(false);

  const mapDivRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapDivRef.current || mapRef.current) return;

    const initialCenter: [number, number] = userCoords
      ? [userCoords.lat, userCoords.lng]
      : CHENNAI_CENTER;

    const map = L.map(mapDivRef.current, {
      center: initialCenter,
      zoom: userCoords ? 14 : 12,
      zoomControl: false,
      attributionControl: false,
    });

    const initialTile = TILE_LAYERS.standard;
    tileLayerRef.current = L.tileLayer(initialTile.url, {
      attribution: initialTile.attribution,
      maxZoom: initialTile.maxZoom,
    }).addTo(map);

    overlayGroupRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    setTimeout(() => map.invalidateSize(), 180);

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      overlayGroupRef.current = null;
      userLayerRef.current = null;
    };
  }, []);

  // Switch tile layer cleanly
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = TILE_LAYERS[mapMode];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [mapMode]);

  // Helper to select & plot ANY route (pinned or any of 699 master routes)
  const focusRouteByNumber = (routeNo: string, catalogRoute?: MtcCatalogRoute) => {
    const existing = trackedRoutes.find(
      (r) => (catalogRoute ? r.key === catalogRoute.id : r.routeNo.toLowerCase() === routeNo.toLowerCase())
    );

    let target = existing || null;
    if (!target) {
      if (catalogRoute) {
        target = buildCatalogTrackedRoute(catalogRoute);
      } else {
        target = buildPinnedTrackedRoute(routeNo);
        if (!target) {
          const found = ALL_MTC_ROUTES.find(
            (r) => r.routeNo.toLowerCase() === routeNo.toLowerCase()
          );
          if (found) target = buildCatalogTrackedRoute(found);
        }
      }

      if (target) {
        const added = target;
        setTrackedRoutes((prev) =>
          prev.some((r) => r.key === added.key) ? prev : [...prev, added]
        );
        setBuses((prev) =>
          prev.some((b) => b.routeKey === added.key)
            ? prev
            : [...prev, ...spawnBusesForRoutes([added])]
        );
      }
    }

    if (target) {
      setSelectedRouteKey(target.key);
      setSelectedBusId(null);
      setSelectedStop(null);
      setSearchFocused(false);
      if (mapRef.current && target.stops.length >= 2) {
        const bounds = L.latLngBounds(target.stops.map((s) => [s.lat, s.lng] as [number, number]));
        mapRef.current.fitBounds(bounds, { padding: [46, 46], maxZoom: 14, animate: true });
      } else if (mapRef.current && target.stops[0]) {
        mapRef.current.setView([target.stops[0].lat, target.stops[0].lng], 14, { animate: true });
      }
    }
  };

  // Focus a Chennai stop on the map
  const focusStop = (stop: StopCoord) => {
    setSelectedStop(stop);
    setSelectedRouteKey(null);
    setSelectedBusId(null);
    setSearchFocused(false);
    mapRef.current?.setView([stop.lat, stop.lng], 15, { animate: true });
  };

  // Handle initial handoff from HomePage search / stop / route click
  useEffect(() => {
    if (!initialQuery && !initialRouteNo && !initialStopName) return;

    if (initialRouteNo) {
      setSearchQuery(initialRouteNo);
      focusRouteByNumber(initialRouteNo);
    } else if (initialStopName) {
      const stop = getStopCoordinates(initialStopName);
      if (stop) {
        setSearchQuery(stop.name);
        focusStop(stop);
      }
    } else if (initialQuery) {
      setSearchQuery(initialQuery);
      setSearchFocused(true);
    }

    onConsumeInitial?.();
  }, [initialQuery, initialRouteNo, initialStopName]);

  // Auto-center once when real GPS lock comes in
  useEffect(() => {
    if (userCoords && mapRef.current && !didAutoCenterGps && !selectedRouteKey && !selectedStop) {
      mapRef.current.setView([userCoords.lat, userCoords.lng], 14, { animate: true });
      setDidAutoCenterGps(true);
    }
  }, [userCoords, didAutoCenterGps, selectedRouteKey, selectedStop]);

  // Compute nearest real Chennai stops relative to user GPS (or selected stop / Chennai center)
  const referenceLatLng = useMemo<[number, number]>(() => {
    if (userCoords) return [userCoords.lat, userCoords.lng];
    if (selectedStop) return [selectedStop.lat, selectedStop.lng];
    return CHENNAI_CENTER;
  }, [userCoords, selectedStop]);

  const userDistanceFromChennaiKm = useMemo(() => {
    if (!userCoords) return 0;
    return haversineKm(userCoords.lat, userCoords.lng, 13.0067, 80.2206);
  }, [userCoords]);

  const nearestStops = useMemo(
    () => findNearestStops(referenceLatLng[0], referenceLatLng[1], 6),
    [referenceLatLng]
  );

  // Smoothly animate live buses along their route stops
  useEffect(() => {
    const timer = setInterval(() => {
      setBuses((prev) =>
        prev.map((bus) => {
          const route = trackedRoutes.find((r) => r.key === bus.routeKey);
          if (!route || route.stops.length < 2) return bus;
          const maxSeg = route.stops.length - 2;
          let nextProgress = bus.progress + 0.06 * bus.direction;
          let nextSeg = Math.min(maxSeg, Math.max(0, bus.segmentIndex));
          let nextDir = bus.direction;

          if (nextProgress >= 1) {
            if (nextSeg < maxSeg) {
              nextSeg += 1;
              nextProgress = 0;
            } else {
              nextProgress = 1;
              nextDir = -1;
            }
          } else if (nextProgress <= 0) {
            if (nextSeg > 0) {
              nextSeg -= 1;
              nextProgress = 1;
            } else {
              nextProgress = 0;
              nextDir = 1;
            }
          }

          return { ...bus, segmentIndex: nextSeg, progress: nextProgress, direction: nextDir };
        })
      );
    }, 1500);
    return () => clearInterval(timer);
  }, [trackedRoutes]);

  // Real-time search across all 699 routes, 4 pinned corridors, and 150+ Chennai stops
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { routes: [] as MtcCatalogRoute[], pinned: [] as string[], stops: [] as StopCoord[] };

    const pinnedMatches: string[] = [];
    for (const c of PINNED_CORRIDORS) {
      const text = `${c.from} ${c.to} ${c.busNumbers.join(' ')}`.toLowerCase();
      if (text.includes(q)) {
        for (const b of c.busNumbers) {
          if (!pinnedMatches.includes(b)) pinnedMatches.push(b);
        }
      }
    }

    const stopMatches = CHENNAI_STOPS_GEO.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.aliases || []).some((a) => a.toLowerCase().includes(q))
    ).slice(0, 6);

    const routeMatches = ALL_MTC_ROUTES.filter((r) => {
      const hay = `${r.routeNo} ${r.origin} ${r.destination} ${r.viaText}`.toLowerCase();
      return hay.includes(q);
    }).slice(0, 12);

    return {
      pinned: pinnedMatches.slice(0, 6),
      routes: routeMatches,
      stops: stopMatches,
    };
  }, [searchQuery]);

  // Render real user GPS blue dot + accuracy halo
  useEffect(() => {
    const layer = userLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (userCoords) {
      if (userCoords.accuracy > 0 && userCoords.accuracy < 2000) {
        L.circle([userCoords.lat, userCoords.lng], {
          radius: userCoords.accuracy,
          color: '#1a73e8',
          weight: 1,
          fillColor: '#1a73e8',
          fillOpacity: 0.12,
        }).addTo(layer);
      }

      const gpsIcon = L.divIcon({
        className: 'user-gps-marker',
        html: `<div style="position:relative;width:24px;height:24px;display:flex;align-items:center;justify-content:center;">
          <span style="position:absolute;inset:0;border-radius:999px;background:rgba(26,115,232,0.28);animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>
          <span style="position:relative;width:14px;height:14px;border-radius:999px;background:#1a73e8;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></span>
        </div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      L.marker([userCoords.lat, userCoords.lng], { icon: gpsIcon, zIndexOffset: 1000 })
        .bindTooltip(`You are here (±${userCoords.accuracy}m)`, { direction: 'top', offset: [0, -10] })
        .addTo(layer);
    }
  }, [userCoords]);

  // Render routes, stop dots, nearby bus stop pins, and moving live buses
  useEffect(() => {
    const group = overlayGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // Nearby Chennai bus stops (subtle blue-ringed pins)
    if (!selectedRouteKey) {
      nearestStops.forEach((stop) => {
        const isPicked = selectedStop?.name === stop.name;
        const stopIcon = L.divIcon({
          className: 'nearby-stop-pin',
          html: `<div style="
            display:flex;align-items:center;justify-content:center;
            width:${isPicked ? 28 : 22}px;height:${isPicked ? 28 : 22}px;
            border-radius:999px;
            background:${isPicked ? '#ea4b51' : '#ffffff'};
            border:2.5px solid ${isPicked ? '#ffffff' : '#0066cc'};
            box-shadow:0 3px 10px rgba(0,0,0,0.24);
            color:${isPicked ? '#ffffff' : '#0066cc'};
            font:900 10px/1 system-ui, sans-serif;
          ">B</div>`,
          iconSize: [isPicked ? 28 : 22, isPicked ? 28 : 22],
          iconAnchor: [isPicked ? 14 : 11, isPicked ? 14 : 11],
        });

        L.marker([stop.lat, stop.lng], { icon: stopIcon, zIndexOffset: isPicked ? 500 : 100 })
          .bindTooltip(
            `${stop.name}${userCoords ? ` · ${formatDistance(stop.distanceKm)}` : ''}`,
            { direction: 'top', offset: [0, -10] }
          )
          .on('click', () => focusStop(stop))
          .addTo(group);
      });
    }

    // Tracked route polylines & stop dots
    trackedRoutes.forEach((route) => {
      if (selectedRouteKey && route.key !== selectedRouteKey) return;
      const isFocused = selectedRouteKey === route.key;
      const latLngs: [number, number][] = route.stops.map((s) => [s.lat, s.lng]);

      L.polyline(latLngs, {
        color: route.color,
        weight: isFocused ? 5.5 : 3.5,
        opacity: isFocused ? 0.92 : 0.45,
        lineJoin: 'round',
      })
        .on('click', () => {
          setSelectedRouteKey(route.key);
          setSelectedBusId(null);
          setSelectedStop(null);
        })
        .addTo(group);

      route.stops.forEach((stop, sIdx) => {
        const isEnd = sIdx === 0 || sIdx === route.stops.length - 1;
        L.circleMarker([stop.lat, stop.lng], {
          radius: isFocused ? (isEnd ? 6.5 : 4.5) : 3,
          fillColor: isEnd ? route.color : '#ffffff',
          color: isEnd ? '#ffffff' : route.color,
          weight: isFocused ? 2.5 : 1.5,
          opacity: isFocused ? 1 : 0.55,
          fillOpacity: 1,
        })
          .bindTooltip(
            `${stop.name}${stop.isExact ? '' : ' (approx.)'}`,
            { direction: 'top', offset: [0, -6] }
          )
          .on('click', () => {
            setSelectedRouteKey(route.key);
            setSelectedBusId(null);
          })
          .addTo(group);
      });
    });

    // Live moving MTC bus badges
    buses.forEach((bus) => {
      if (selectedRouteKey && bus.routeKey !== selectedRouteKey) return;
      const route = trackedRoutes.find((r) => r.key === bus.routeKey);
      if (!route || route.stops.length < 2) return;

      const a = route.stops[bus.segmentIndex];
      const b = route.stops[bus.segmentIndex + 1];
      if (!a || !b) return;

      const lat = a.lat + (b.lat - a.lat) * bus.progress;
      const lng = a.lng + (b.lng - a.lng) * bus.progress;
      const isBusSelected = selectedBusId === bus.id;

      const icon = L.divIcon({
        className: 'custom-mtc-bus-marker',
        html: `<div style="
          display:flex;align-items:center;justify-content:center;
          min-width:36px;height:24px;padding:0 8px;
          border-radius:999px;background:${route.color};color:#ffffff;
          font:800 10.5px/1 'DM Mono', monospace;
          border:2.5px solid #ffffff;
          box-shadow:0 4px 12px rgba(0,0,0,0.34);
          transform:scale(${isBusSelected ? 1.18 : 1});
          transition:transform 0.2s ease;
        ">${bus.routeNo}</div>`,
        iconSize: [38, 24],
        iconAnchor: [19, 12],
      });

      L.marker([lat, lng], { icon, zIndexOffset: isBusSelected ? 900 : 300 })
        .on('click', () => {
          setSelectedBusId(bus.id);
          setSelectedRouteKey(bus.routeKey);
          setSelectedStop(null);
          mapRef.current?.panTo([lat, lng], { animate: true });
        })
        .addTo(group);
    });
  }, [trackedRoutes, buses, selectedRouteKey, selectedBusId, nearestStops, selectedStop, userCoords]);

  const handleLocateMe = () => {
    if (userCoords && mapRef.current) {
      mapRef.current.setView([userCoords.lat, userCoords.lng], 15, { animate: true });
      setSelectedRouteKey(null);
      setSelectedBusId(null);
    } else {
      onRequestLocation();
    }
  };

  const handleResetOverview = () => {
    setSelectedRouteKey(null);
    setSelectedBusId(null);
    setSelectedStop(null);
    mapRef.current?.setView(CHENNAI_CENTER, 12, { animate: true });
  };

  const selectedBus = buses.find((b) => b.id === selectedBusId) || null;
  const activeRouteObj = selectedRouteKey
    ? trackedRoutes.find((r) => r.key === selectedRouteKey) || null
    : null;
  const activeRouteRev = activeRouteObj ? !!routeReversed[activeRouteObj.key] : false;
  const activeRouteDisplayStops = activeRouteObj
    ? activeRouteRev
      ? [...activeRouteObj.stops].reverse()
      : activeRouteObj.stops
    : [];

  const showDropdown =
    searchFocused &&
    searchQuery.trim().length > 0 &&
    (searchResults.pinned.length > 0 ||
      searchResults.routes.length > 0 ||
      searchResults.stops.length > 0);

  return (
    <div className="flex flex-col h-full bg-[#f4f5f7] text-slate-800 font-sans" id="chennai-live-bus-map">
      {/* Top Chennai One Tracker Header */}
      <div className="px-3.5 pt-3 pb-2.5 bg-white border-b border-slate-200/80 space-y-2 shrink-0 z-20 relative">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-[15px] font-black flex items-center gap-1.5 text-slate-900 leading-tight">
              <Radio className="w-4 h-4 text-[#ea4b51] animate-pulse shrink-0" />
              <span className="truncate">Live Bus Tracker</span>
            </h2>
            <p className="text-[10.5px] font-medium text-[#70757a] truncate mt-0.5">
              {locationStatus === 'active' && userCoords
                ? userDistanceFromChennaiKm > 60
                  ? `GPS locked (±${userCoords.accuracy}m) · Outside Chennai grid`
                  : `GPS active (±${userCoords.accuracy}m) · ${nearestStops[0]?.name} (${formatDistance(nearestStops[0]?.distanceKm || 0)})`
                : locationStatus === 'locating'
                  ? 'Acquiring mobile / browser GPS...'
                  : `${ALL_MTC_ROUTES.length + 4} MTC routes · Enable GPS for nearby stops`}
            </p>
          </div>

          {/* Tile Layer Switcher */}
          <div className="flex bg-[#f4f5f7] p-0.5 rounded-xl text-[10px] font-bold shrink-0">
            {(['standard', 'satellite', 'terrain'] as MapMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setMapMode(mode)}
                className={`px-2 py-1 rounded-lg capitalize transition-all cursor-pointer ${
                  mapMode === mode
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Search across ALL 699 MTC routes + Pinned corridors + Stops */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search any bus (51B, 99, 570S) or stop..."
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchFocused(true);
            }}
            className="w-full h-[38px] bg-[#f4f5f7] rounded-[12px] pl-9 pr-8 text-[13px] font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-slate-900/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchFocused(false);
              }}
              aria-label="Clear search"
              className="w-6 h-6 rounded-full hover:bg-slate-200 text-slate-500 flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Instant Search Dropdown */}
          {showDropdown && (
            <div className="absolute left-0 right-0 top-[44px] bg-white rounded-2xl border border-slate-200 shadow-2xl max-h-[260px] overflow-y-auto no-scrollbar z-50 divide-y divide-slate-100">
              {searchResults.pinned.map((busNo) => (
                <button
                  key={`pin-${busNo}`}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setSearchQuery(busNo);
                    focusRouteByNumber(busNo);
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-left hover:bg-slate-50 cursor-pointer"
                >
                  <span className="min-w-[54px] px-2 py-1 rounded-lg bg-slate-900 text-white text-[11.5px] font-bold text-center">
                    {busNo}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-semibold text-slate-900 truncate">
                      South Chennai Pinned Route
                    </span>
                    <span className="block text-[10.5px] text-[#70757a]">Tap to track live on map</span>
                  </span>
                </button>
              ))}

              {searchResults.stops.map((stop) => (
                <button
                  key={`stop-${stop.name}`}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setSearchQuery(stop.name);
                    focusStop(stop);
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-left hover:bg-slate-50 cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-full bg-blue-50 text-[#0066cc] flex items-center justify-center shrink-0">
                    <MapPin className="w-3.5 h-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-semibold text-slate-900 truncate">
                      {stop.name}
                    </span>
                    <span className="block text-[10.5px] text-[#70757a]">
                      Bus Stop
                      {userCoords ? ` · ${formatDistance(haversineKm(userCoords.lat, userCoords.lng, stop.lat, stop.lng))}` : ''}
                    </span>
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
                    focusRouteByNumber(route.routeNo, route);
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
                    <span className="block text-[10.5px] text-[#70757a] truncate">
                      {ROUTE_CATEGORY_LABELS[route.category]} · {route.via.length + 2} stops
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quick Route Filter Chips */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {QUICK_ROUTES.map((routeNo) => {
            const matched = trackedRoutes.find((r) => r.routeNo === routeNo);
            const active = matched && selectedRouteKey === matched.key;
            return (
              <button
                key={routeNo}
                type="button"
                onClick={() => {
                  if (active) {
                    setSelectedRouteKey(null);
                    setSelectedBusId(null);
                  } else {
                    focusRouteByNumber(routeNo);
                  }
                }}
                className={`min-h-[30px] px-2.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-[#f4f5f7] text-slate-700 hover:bg-slate-200/80'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: getColorForRoute(routeNo) }}
                />
                {routeNo}
              </button>
            );
          })}
        </div>
      </div>

      {/* Real Interactive OpenStreetMap Canvas */}
      <div className="relative flex-grow min-h-[240px] z-0">
        <div ref={mapDivRef} className="w-full h-full" />

        {/* Right floating GPS & Recenter Controls */}
        <div className="absolute bottom-4 right-3.5 z-[400] flex flex-col gap-2">
          <button
            type="button"
            onClick={handleLocateMe}
            aria-label="Center on my GPS location"
            title="My GPS location"
            className={`w-11 h-11 rounded-full shadow-lg border flex items-center justify-center active:scale-95 transition-all cursor-pointer ${
              locationStatus === 'active'
                ? 'bg-[#1a73e8] border-white text-white'
                : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
            }`}
          >
            {locationStatus === 'locating' ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#1a73e8]" />
            ) : (
              <LocateFixed className="w-5 h-5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleResetOverview}
            aria-label="Recenter on Chennai"
            title="Chennai overview"
            className="w-10 h-10 rounded-full bg-white shadow-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer self-center"
          >
            <Crosshair className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Chennai One Tracker Drawer Card (cleared above floating bottom navbar) */}
      <div
        className="px-4 pt-3 pb-28 bg-white border-t border-slate-200 shrink-0 z-10 max-h-[310px] overflow-y-auto no-scrollbar"
        id="live-map-footer-card"
      >
        {/* 1. Selected Live Bus View */}
        {selectedBus && activeRouteObj ? (
          <div className="space-y-2.5">
            <div className="flex justify-between items-start gap-2">
              <div className="min-w-0">
                <span
                  className="text-[10.5px] font-mono font-extrabold text-white px-2.5 py-0.5 rounded-full"
                  style={{ backgroundColor: activeRouteObj.color }}
                >
                  BUS {selectedBus.routeNo}
                </span>
                <h4 className="text-[13.5px] font-bold text-slate-900 mt-1 flex items-center gap-1.5 truncate">
                  <Navigation className="w-3.5 h-3.5 text-[#ea4b51] shrink-0" />
                  <span className="truncate">
                    {activeRouteObj.source} ↔ {activeRouteObj.destination}
                  </span>
                </h4>
              </div>
              <div className="text-right shrink-0">
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    selectedBus.status === 'On Time'
                      ? 'bg-[#e8f8ef] text-[#0f7b45]'
                      : selectedBus.status === 'Crowded'
                        ? 'bg-[#fff5e6] text-[#c26a0d]'
                        : 'bg-[#fef2f2] text-[#ea4b51]'
                  }`}
                >
                  {selectedBus.status}
                </span>
                <p className="text-[11.5px] font-mono font-bold text-slate-600 mt-1 tabular-nums">
                  {selectedBus.speed} km/h
                </p>
              </div>
            </div>

            <div className="bg-[#f4f5f7] px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <span className="text-[10px] text-[#70757a] font-semibold block">
                  Approaching stop
                </span>
                <span className="text-slate-900 font-bold truncate block">
                  {
                    activeRouteObj.stops[
                      Math.min(
                        activeRouteObj.stops.length - 1,
                        Math.max(0, selectedBus.segmentIndex + (selectedBus.direction === 1 ? 1 : 0))
                      )
                    ]?.name
                  }
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBusId(null)}
                className="text-xs font-bold text-[#0066cc] hover:underline cursor-pointer shrink-0"
              >
                Route Stops
              </button>
            </div>
          </div>
        ) : activeRouteObj ? (
          /* 2. Selected Route View (with Reverse & Full Ordered Stops) */
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h4 className="text-[14px] font-bold text-slate-900 flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: activeRouteObj.color }}
                  />
                  <span>Route {activeRouteObj.routeNo}</span>
                  <span className="text-[11px] font-medium text-[#70757a]">
                    {activeRouteObj.categoryLabel}
                  </span>
                </h4>
                <p className="text-[11.5px] text-slate-600 font-medium truncate mt-0.5">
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
                  className="w-8 h-8 rounded-full bg-[#f4f5f7] hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRouteKey(null);
                    setSelectedBusId(null);
                  }}
                  className="text-[11.5px] font-bold text-[#0066cc] hover:underline px-1 cursor-pointer"
                >
                  Nearby
                </button>
              </div>
            </div>

            {activeRouteObj.notes && (
              <p className="text-[10.5px] text-slate-500 italic leading-snug">
                {activeRouteObj.notes}
              </p>
            )}

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {activeRouteDisplayStops.map((s, idx) => (
                <React.Fragment key={`${s.name}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => mapRef.current?.setView([s.lat, s.lng], 15, { animate: true })}
                    className="shrink-0 text-[11px] font-semibold text-slate-800 bg-[#f4f5f7] hover:bg-slate-200 px-2.5 py-1 rounded-full cursor-pointer whitespace-nowrap"
                  >
                    {s.name}
                  </button>
                  {idx < activeRouteDisplayStops.length - 1 && (
                    <span className="text-slate-300 text-xs shrink-0">→</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        ) : selectedStop ? (
          /* 3. Selected Bus Stop View with all buses serving that stop */
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h4 className="text-[14px] font-bold text-slate-900 flex items-center gap-1.5 truncate">
                  <MapPin className="w-4 h-4 text-[#ea4b51] shrink-0" />
                  <span className="truncate">{selectedStop.name}</span>
                </h4>
                <p className="text-[11px] text-[#70757a] mt-0.5 tabular-nums">
                  {userCoords
                    ? `${formatDistance(haversineKm(userCoords.lat, userCoords.lng, selectedStop.lat, selectedStop.lng))} from your GPS`
                    : 'Chennai MTC Bus Stop'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStop(null)}
                className="text-[11.5px] font-bold text-[#0066cc] hover:underline cursor-pointer shrink-0"
              >
                All Nearby
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {getRoutesPassingStop(selectedStop.name, 12).map((routeNo) => (
                <button
                  key={routeNo}
                  type="button"
                  onClick={() => focusRouteByNumber(routeNo)}
                  className="min-h-[34px] px-3 rounded-[10px] bg-[#f4f5f7] hover:bg-slate-900 hover:text-white text-slate-900 text-[12px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Bus className="w-3.5 h-3.5" />
                  <span>{routeNo}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* 4. Default View: Enable GPS Banner or Real Nearest Bus Stops List */
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-[12.5px] font-bold text-slate-900">
                {locationStatus === 'active'
                  ? 'Nearest Bus Stops to You'
                  : 'Nearby Chennai Bus Stops'}
              </h4>
              {locationStatus !== 'active' && (
                <button
                  type="button"
                  onClick={onRequestLocation}
                  className="min-h-[30px] px-3 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-all shrink-0"
                >
                  <LocateFixed className="w-3 h-3" />
                  <span>{locationStatus === 'locating' ? 'Locating...' : 'Enable GPS'}</span>
                </button>
              )}
            </div>

            {locationError && locationStatus !== 'active' && (
              <p className="text-[11px] text-[#c26a0d] font-medium leading-snug">
                {locationError}
              </p>
            )}

            <div className="space-y-1.5">
              {nearestStops.slice(0, 3).map((stop) => (
                <div
                  key={stop.name}
                  className="flex items-center justify-between gap-2 py-2 border-b border-slate-100 last:border-b-0"
                >
                  <button
                    type="button"
                    onClick={() => focusStop(stop)}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span className="w-7 h-7 rounded-full bg-blue-50 text-[#0066cc] flex items-center justify-center text-[11px] font-black shrink-0">
                      B
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12.5px] font-semibold text-slate-900 truncate">
                        {stop.name}
                      </span>
                      <span className="block text-[10.5px] text-[#70757a] truncate">
                        {stop.routes.length > 0
                          ? `Buses: ${stop.routes.slice(0, 4).join(', ')}`
                          : 'Tap to inspect'}
                      </span>
                    </span>
                  </button>
                  {userCoords && (
                    <span className="text-[11px] font-bold text-[#0066cc] tabular-nums shrink-0">
                      {formatDistance(stop.distanceKm)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
