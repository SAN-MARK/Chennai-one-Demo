import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapMode } from '../types';
import { Crosshair, Navigation, Radio, Search, MapPin } from 'lucide-react';

interface RealRoute {
  routeNumber: string;
  source: string;
  destination: string;
  color: string;
  stops: { name: string; lat: number; lng: number }[];
}

interface RealBus {
  id: string;
  routeNumber: string;
  segmentIndex: number;
  progress: number;
  direction: 1 | -1;
  speed: number;
  status: 'On Time' | 'Crowded' | 'Delayed';
}

const CHENNAI_CENTER: [number, number] = [13.0067, 80.2206];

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

const REAL_CHENNAI_ROUTES: RealRoute[] = [
  {
    routeNumber: '21G',
    source: 'Broadway',
    destination: 'Tambaram',
    color: '#e11d48',
    stops: [
      { name: 'Broadway Terminal', lat: 13.0897, lng: 80.2838 },
      { name: 'Chennai Central', lat: 13.0827, lng: 80.2707 },
      { name: 'Saidapet', lat: 13.0213, lng: 80.2231 },
      { name: 'Guindy Estate', lat: 13.0067, lng: 80.2105 },
      { name: 'Chromepet', lat: 12.9516, lng: 80.1462 },
      { name: 'Tambaram West', lat: 12.9249, lng: 80.1188 },
    ],
  },
  {
    routeNumber: '102',
    source: 'Broadway',
    destination: 'Siruseri',
    color: '#2563eb',
    stops: [
      { name: 'Broadway Terminal', lat: 13.0897, lng: 80.2838 },
      { name: 'Marina Beach', lat: 13.0500, lng: 80.2824 },
      { name: 'Adyar Depot', lat: 13.0012, lng: 80.2565 },
      { name: 'Thiruvanmiyur', lat: 12.9830, lng: 80.2594 },
      { name: 'Sholinganallur', lat: 12.9010, lng: 80.2279 },
      { name: 'Siruseri IT Park', lat: 12.8260, lng: 80.2194 },
    ],
  },
  {
    routeNumber: '19B',
    source: 'Saidapet',
    destination: 'Kelambakkam',
    color: '#059669',
    stops: [
      { name: 'Saidapet', lat: 13.0213, lng: 80.2231 },
      { name: 'Velachery', lat: 12.9815, lng: 80.2180 },
      { name: 'Guru Nanak College', lat: 12.9905, lng: 80.2244 },
      { name: 'Pallikaranai', lat: 12.9349, lng: 80.2071 },
      { name: 'Medavakkam Rd.Jn', lat: 12.9171, lng: 80.1923 },
      { name: 'Kelambakkam', lat: 12.7872, lng: 80.2216 },
    ],
  },
  {
    routeNumber: '570',
    source: 'CMBT',
    destination: 'Sholinganallur',
    color: '#d97706',
    stops: [
      { name: 'CMBT Koyambedu', lat: 13.0694, lng: 80.2059 },
      { name: 'Ashok Pillar', lat: 13.0373, lng: 80.2121 },
      { name: 'Guindy Estate', lat: 13.0067, lng: 80.2105 },
      { name: 'Velachery', lat: 12.9815, lng: 80.2180 },
      { name: 'Sholinganallur', lat: 12.9010, lng: 80.2279 },
    ],
  },
];

const INITIAL_REAL_BUSES: RealBus[] = [
  { id: 'bus-21g-a', routeNumber: '21G', segmentIndex: 1, progress: 0.35, direction: 1, speed: 34, status: 'On Time' },
  { id: 'bus-21g-b', routeNumber: '21G', segmentIndex: 4, progress: 0.6, direction: -1, speed: 28, status: 'Crowded' },
  { id: 'bus-102-a', routeNumber: '102', segmentIndex: 2, progress: 0.25, direction: 1, speed: 38, status: 'On Time' },
  { id: 'bus-19b-a', routeNumber: '19B', segmentIndex: 1, progress: 0.5, direction: 1, speed: 31, status: 'On Time' },
  { id: 'bus-570-a', routeNumber: '570', segmentIndex: 2, progress: 0.4, direction: 1, speed: 25, status: 'Delayed' },
];

export default function LiveMap() {
  const [mapMode, setMapMode] = useState<MapMode>('standard');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeRouteFilter, setActiveRouteFilter] = useState<string[]>(['21G', '102', '19B', '570']);
  const [selectedRoute, setSelectedRoute] = useState<string | null>(null);
  const [selectedBusId, setSelectedBusId] = useState<string | null>(null);
  const [buses, setBuses] = useState<RealBus[]>(INITIAL_REAL_BUSES);

  const mapDivRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapDivRef.current || mapRef.current) return;

    const map = L.map(mapDivRef.current, {
      center: CHENNAI_CENTER,
      zoom: 12,
      zoomControl: false,
      attributionControl: false,
    });

    const initialTile = TILE_LAYERS.standard;
    tileLayerRef.current = L.tileLayer(initialTile.url, {
      attribution: initialTile.attribution,
      maxZoom: initialTile.maxZoom,
    }).addTo(map);

    overlayGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Ensure proper layout inside animated tab container
    setTimeout(() => map.invalidateSize(), 180);

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      overlayGroupRef.current = null;
    };
  }, []);

  // Switch tile layer when mapMode changes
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

  // Smoothly move buses along real Chennai GPS segments
  useEffect(() => {
    const timer = setInterval(() => {
      setBuses((prev) =>
        prev.map((bus) => {
          const route = REAL_CHENNAI_ROUTES.find((r) => r.routeNumber === bus.routeNumber);
          if (!route) return bus;
          const maxSeg = route.stops.length - 2;
          let nextProgress = bus.progress + 0.08 * bus.direction;
          let nextSeg = bus.segmentIndex;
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
  }, []);

  const filteredRoutes = useMemo(
    () =>
      REAL_CHENNAI_ROUTES.filter(
        (route) =>
          activeRouteFilter.includes(route.routeNumber) &&
          (searchQuery.trim() === '' ||
            route.routeNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
            route.source.toLowerCase().includes(searchQuery.toLowerCase()) ||
            route.destination.toLowerCase().includes(searchQuery.toLowerCase()) ||
            route.stops.some((s) => s.name.toLowerCase().includes(searchQuery.toLowerCase())))
      ),
    [activeRouteFilter, searchQuery]
  );

  // Sync routes, stops, and live moving bus markers onto the Leaflet map
  useEffect(() => {
    const group = overlayGroupRef.current;
    if (!group) return;
    group.clearLayers();

    filteredRoutes.forEach((route) => {
      const isSelected = !selectedRoute || selectedRoute === route.routeNumber;
      const latLngs: [number, number][] = route.stops.map((s) => [s.lat, s.lng]);

      L.polyline(latLngs, {
        color: route.color,
        weight: isSelected ? 5 : 3,
        opacity: isSelected ? 0.85 : 0.25,
        lineJoin: 'round',
      })
        .on('click', () => {
          setSelectedRoute(route.routeNumber);
          setSelectedBusId(null);
        })
        .addTo(group);

      route.stops.forEach((stop) => {
        L.circleMarker([stop.lat, stop.lng], {
          radius: isSelected ? 5 : 3,
          fillColor: '#ffffff',
          color: route.color,
          weight: 2.5,
          opacity: isSelected ? 1 : 0.35,
          fillOpacity: 1,
        })
          .bindTooltip(stop.name, { direction: 'top', offset: [0, -6] })
          .on('click', () => {
            setSelectedRoute(route.routeNumber);
            setSelectedBusId(null);
          })
          .addTo(group);
      });
    });

    buses.forEach((bus) => {
      if (!activeRouteFilter.includes(bus.routeNumber)) return;
      if (selectedRoute && bus.routeNumber !== selectedRoute) return;
      const route = filteredRoutes.find((r) => r.routeNumber === bus.routeNumber);
      if (!route) return;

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
          min-width:34px;height:24px;padding:0 7px;
          border-radius:999px;background:${route.color};color:#ffffff;
          font:800 10px/1 'DM Mono', monospace;
          border:2.5px solid #ffffff;
          box-shadow:0 4px 12px rgba(0,0,0,0.32);
          transform:scale(${isBusSelected ? 1.18 : 1});
          transition:transform 0.2s ease;
        ">${bus.routeNumber}</div>`,
        iconSize: [36, 24],
        iconAnchor: [18, 12],
      });

      L.marker([lat, lng], { icon })
        .on('click', () => {
          setSelectedBusId(bus.id);
          setSelectedRoute(bus.routeNumber);
          mapRef.current?.panTo([lat, lng], { animate: true });
        })
        .addTo(group);
    });
  }, [filteredRoutes, buses, activeRouteFilter, selectedRoute, selectedBusId]);

  const handleRouteToggle = (routeNo: string) => {
    if (activeRouteFilter.includes(routeNo)) {
      const next = activeRouteFilter.filter((r) => r !== routeNo);
      setActiveRouteFilter(next);
      if (selectedRoute === routeNo) setSelectedRoute(null);
    } else {
      setActiveRouteFilter([...activeRouteFilter, routeNo]);
    }
  };

  const handleRecenter = () => {
    mapRef.current?.setView(CHENNAI_CENTER, 12, { animate: true });
  };

  const selectedBus = buses.find((b) => b.id === selectedBusId) || null;
  const selectedBusRoute = selectedBus
    ? REAL_CHENNAI_ROUTES.find((r) => r.routeNumber === selectedBus.routeNumber)
    : null;
  const activeRouteObj = selectedRoute
    ? REAL_CHENNAI_ROUTES.find((r) => r.routeNumber === selectedRoute)
    : null;

  return (
    <div className="flex flex-col h-full bg-[#f8f9fa] text-slate-800 font-sans" id="chennai-live-bus-map">
      {/* Upper control header */}
      <div className="p-3.5 bg-white border-b border-slate-200/80 space-y-2.5 shrink-0 z-10">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-display font-black flex items-center gap-1.5 text-slate-900">
              <Radio className="w-4 h-4 text-rose-500 animate-pulse" />
              Live MTC Chennai Map
            </h2>
            <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
              Real OpenStreetMap Corridor
            </p>
          </div>

          {/* Multi-mode tile switcher */}
          <div className="flex bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-[10px] font-bold shrink-0">
            {(['standard', 'satellite', 'terrain'] as MapMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setMapMode(mode)}
                className={`px-2 py-1 rounded-lg capitalize transition-all cursor-pointer ${
                  mapMode === mode
                    ? 'bg-gradient-to-r from-[#ff0a24] to-[#db0060] text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Search stop or route */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search route or Chennai stop..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-rose-500"
          />
        </div>

        {/* Route Filter Pills */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {REAL_CHENNAI_ROUTES.map((route) => {
            const isActive = activeRouteFilter.includes(route.routeNumber);
            return (
              <button
                key={route.routeNumber}
                type="button"
                onClick={() => handleRouteToggle(route.routeNumber)}
                className={`px-3 py-1 rounded-full text-[10px] font-mono font-extrabold flex items-center gap-1.5 border transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: isActive ? route.color : '#94a3b8' }}
                />
                {route.routeNumber}
              </button>
            );
          })}
        </div>
      </div>

      {/* Real Interactive Leaflet Map Canvas */}
      <div className="relative flex-grow min-h-[260px] z-0">
        <div ref={mapDivRef} className="w-full h-full" />

        {/* Recenter button */}
        <button
          type="button"
          onClick={handleRecenter}
          aria-label="Recenter on Chennai"
          className="absolute bottom-4 right-4 z-[400] w-10 h-10 rounded-full bg-white shadow-lg border border-slate-200 flex items-center justify-center text-slate-800 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
        >
          <Crosshair className="w-5 h-5" />
        </button>
      </div>

      {/* Bottom Info Card (cleared above floating Android navbar) */}
      <div
        className="px-4 pt-3.5 pb-28 bg-white border-t border-slate-200 shrink-0 z-10"
        id="live-map-footer-card"
      >
        {selectedBus && selectedBusRoute ? (
          <div className="space-y-2.5">
            <div className="flex justify-between items-start">
              <div>
                <span
                  className="text-[10px] font-mono font-extrabold text-white px-2.5 py-0.5 rounded-full"
                  style={{ backgroundColor: selectedBusRoute.color }}
                >
                  MTC BUS {selectedBus.routeNumber}
                </span>
                <h4 className="text-sm font-black text-slate-900 mt-1 flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-rose-500" />
                  {selectedBusRoute.source} ↔ {selectedBusRoute.destination}
                </h4>
              </div>
              <div className="text-right">
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                    selectedBus.status === 'On Time'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : selectedBus.status === 'Crowded'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {selectedBus.status}
                </span>
                <p className="text-xs font-mono font-bold text-slate-500 mt-1">
                  {selectedBus.speed} km/h
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">
                  Approaching Stop
                </span>
                <span className="text-slate-800 font-bold">
                  {
                    selectedBusRoute.stops[
                      Math.min(
                        selectedBusRoute.stops.length - 1,
                        Math.max(0, selectedBus.segmentIndex + (selectedBus.direction === 1 ? 1 : 0))
                      )
                    ].name
                  }
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBusId(null)}
                className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        ) : activeRouteObj ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: activeRouteObj.color }}
                  />
                  Route {activeRouteObj.routeNumber}
                </h4>
                <p className="text-[11px] text-slate-500 font-medium">
                  {activeRouteObj.source} → {activeRouteObj.destination}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRoute(null)}
                className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
              >
                All Routes
              </button>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
              {activeRouteObj.stops.map((s, idx) => (
                <React.Fragment key={s.name}>
                  <span className="shrink-0 text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded-full">
                    {s.name}
                  </span>
                  {idx < activeRouteObj.stops.length - 1 && (
                    <span className="text-slate-300 text-xs shrink-0">→</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-rose-50 flex items-center justify-center text-rose-500 shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-black text-slate-900">
                Live Chennai MTC Network
              </h4>
              <p className="text-[11px] text-slate-500 font-medium">
                Pan, zoom, or tap any moving bus badge to inspect route stops and speed.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
