import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, MapPin, X, Bus, Clock, LocateFixed, Loader2, Languages, Scale } from 'lucide-react';
import {
  PremiumBus3DIcon,
  ChennaiSkylineIllustration,
} from './TransitIllustrations';
import {
  CHENNAI_STOPS_GEO,
  findNearestStops,
  formatDistance,
  getRoutesPassingStop,
} from '../data/chennaiStopsGeo';
import { ALL_MTC_ROUTES, PINNED_CORRIDORS, getEtasForRoute } from '../data/mtcRoutes';
import { LocationStatus, UserGpsCoords } from '../hooks/useUserLocation';

interface HomePageProps {
  onSelectCategory: (category: string) => void;
  onNavigateToTab: (tab: any) => void;
  userCoords: UserGpsCoords | null;
  locationStatus: LocationStatus;
  locationError: string | null;
  onRequestLocation: () => void;
  onOpenTracker: (opts: { query?: string; routeNo?: string; stopName?: string }) => void;
  onOpenSmartScorer?: () => void;
  onOpenLiveTranslate?: () => void;
}

const BANNER_SLIDES = [
  {
    id: 'slide-1',
    cleanBlank: true,
    title: '',
    subtitle: '',
    tag: '',
  },
  {
    id: 'slide-2',
    cleanBlank: false,
    title: 'Monthly MTC Pass',
    subtitle: 'Unlimited bus travel across Chennai limits for ₹1,000.',
    tag: 'MTC PASS',
  },
  {
    id: 'slide-3',
    cleanBlank: false,
    title: 'Instant Bus OTP Boarding',
    subtitle: 'Tap the center blue button to verify and generate your ticket.',
    tag: 'QUICK BOARD',
  },
  {
    id: 'slide-4',
    cleanBlank: false,
    title: 'Live MTC Tracking',
    subtitle: 'Track all 699 Chennai bus routes with your real phone GPS.',
    tag: 'LIVE MAP',
  },
  {
    id: 'slide-5',
    cleanBlank: false,
    title: 'Chennai One Unified App',
    subtitle: 'Bus, Metro, Suburban Train & Auto — all in one place.',
    tag: 'CHENNAI ONE',
  },
];

export default function HomePage({
  onSelectCategory,
  onNavigateToTab,
  userCoords,
  locationStatus,
  locationError,
  onRequestLocation,
  onOpenTracker,
  onOpenSmartScorer,
  onOpenLiveTranslate,
}: HomePageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);
  const [manualStop, setManualStop] = useState<string | null>(null);
  const [showStopPicker, setShowStopPicker] = useState(false);
  const [stopSearch, setStopSearch] = useState('');

  const nearestStops = useMemo(() => {
    if (userCoords) {
      return findNearestStops(userCoords.lat, userCoords.lng, 12);
    }
    return CHENNAI_STOPS_GEO.slice(0, 12).map((s) => ({
      ...s,
      distanceKm: 0,
      routes: getRoutesPassingStop(s.name, 8),
    }));
  }, [userCoords]);

  const activeStopName = manualStop || (userCoords ? nearestStops[0]?.name || null : null);
  const activeStopObj = activeStopName
    ? nearestStops.find((s) => s.name === activeStopName) ||
      CHENNAI_STOPS_GEO.find((s) => s.name === activeStopName)
    : null;
  const activeStopDistance =
    userCoords && activeStopObj && 'distanceKm' in activeStopObj && activeStopObj.distanceKm > 0
      ? formatDistance(activeStopObj.distanceKm)
      : null;

  const isTrackingActive = locationStatus === 'active' || Boolean(manualStop);

  // Real approaching buses serving the active stop (from pinned + 699 master routes)
  const nearbyBuses = useMemo(() => {
    if (!activeStopName) return [];
    const routeNos = getRoutesPassingStop(activeStopName, 5);
    return routeNos.map((routeNo, idx) => {
      const pinned = PINNED_CORRIDORS.find((c) => c.busNumbers.includes(routeNo));
      const cat = ALL_MTC_ROUTES.find((r) => r.routeNo === routeNo);
      const destination = pinned
        ? pinned.to.toLowerCase() === activeStopName.toLowerCase()
          ? pinned.from
          : pinned.to
        : cat
          ? cat.destination.toLowerCase() === activeStopName.toLowerCase()
            ? cat.origin
            : cat.destination
          : 'Chennai';
      const etas = getEtasForRoute(routeNo);
      return {
        route: routeNo,
        destination,
        eta: etas[0] || `${3 + idx * 3} min`,
        status: idx === 0 ? 'Arriving' : idx % 3 === 0 ? 'Crowded' : 'On Time',
      };
    });
  }, [activeStopName]);

  const filteredPickerStops = useMemo(() => {
    const q = stopSearch.trim().toLowerCase();
    const base = userCoords
      ? findNearestStops(userCoords.lat, userCoords.lng, CHENNAI_STOPS_GEO.length)
      : CHENNAI_STOPS_GEO.map((s) => ({ ...s, distanceKm: 0, routes: [] as string[] }));
    if (!q) return base.slice(0, 24);
    return base
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.aliases || []).some((a) => a.toLowerCase().includes(q))
      )
      .slice(0, 24);
  }, [stopSearch, userCoords]);

  const handleEnableLocation = () => {
    setManualStop(null);
    onRequestLocation();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      onOpenTracker({ query: q });
    } else {
      onNavigateToTab('live');
    }
  };

  return (
    <div className="relative w-full h-full flex flex-col bg-[#f4f5f7] font-sans select-none overflow-y-auto no-scrollbar pb-28">
      {/* TOP MAP & ILLUSTRATED HORIZON SECTION */}
      <div className="relative w-full h-[250px] shrink-0 overflow-hidden bg-[#edf4fb]">
        {/* Pale Google-Maps-inspired street grid SVG */}
        <svg
          viewBox="0 0 420 250"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <rect width="420" height="250" fill="#eef4fa" />
          <g fill="#f7f4e8" stroke="#e4e8ee" strokeWidth="1">
            <rect x="28" y="14" width="38" height="28" rx="2" />
            <rect x="74" y="10" width="44" height="32" rx="2" />
            <rect x="132" y="20" width="34" height="24" rx="2" />
            <rect x="180" y="10" width="52" height="34" rx="2" />
            <rect x="248" y="16" width="42" height="30" rx="2" />
            <rect x="304" y="8" width="48" height="36" rx="2" />
            <rect x="364" y="18" width="40" height="26" rx="2" />
            <rect x="18" y="60" width="50" height="34" rx="2" />
            <rect x="86" y="58" width="40" height="40" rx="2" />
            <rect x="148" y="64" width="48" height="30" rx="2" />
            <rect x="218" y="58" width="36" height="44" rx="2" />
            <rect x="276" y="62" width="56" height="32" rx="2" />
            <rect x="348" y="60" width="44" height="38" rx="2" />
          </g>
          <g stroke="#ffffff" strokeWidth="6" strokeLinecap="round">
            <path d="M-10 50 L430 44" />
            <path d="M-10 108 L430 98" />
            <path d="M126 -10 L118 220" />
            <path d="M262 -10 L272 220" />
            <path d="M68 -10 L82 220" strokeWidth="3.5" />
            <path d="M340 -10 L328 220" strokeWidth="3.5" />
            <path d="M198 -10 L192 220" strokeWidth="3.5" />
          </g>
          <g stroke="#dbe5f1" strokeWidth="1" opacity="0.7">
            <path d="M-10 50 L430 44" />
            <path d="M-10 108 L430 98" />
            <path d="M126 -10 L118 220" />
            <path d="M262 -10 L272 220" />
          </g>
        </svg>

        {/* Soft sky-cyan gradient wash */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-white/10 via-[#b7ecff]/70 to-[#9be3ff]"
        />

        {/* Real GPS centered action link inside map area */}
        <div className="relative z-10 flex items-center justify-center h-[160px] pt-8 px-4 text-center">
          {locationStatus === 'locating' ? (
            <div className="inline-flex items-center gap-2 bg-white/90 backdrop-blur-sm px-4 py-1.5 rounded-full text-[13px] font-semibold text-slate-900 shadow-xs">
              <Loader2 className="w-4 h-4 text-[#1a73e8] animate-spin" />
              <span>Locating your GPS...</span>
            </div>
          ) : isTrackingActive && activeStopName ? (
            <button
              type="button"
              onClick={() => onOpenTracker({ stopName: activeStopName })}
              className="inline-flex items-center gap-2 bg-white/90 backdrop-blur-sm px-3.5 py-1.5 rounded-full text-[13px] font-semibold text-slate-900 shadow-xs cursor-pointer active:scale-95 transition-transform"
            >
              <span className="relative flex w-2.5 h-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#1a73e8] opacity-60" />
                <span className="relative inline-flex rounded-full w-2.5 h-2.5 bg-[#1a73e8]" />
              </span>
              <span className="truncate max-w-[230px]">
                Near {activeStopName}
                {activeStopDistance ? ` · ${activeStopDistance}` : ''}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleEnableLocation}
              className="text-[14.5px] font-semibold text-[#111827] underline underline-offset-4 decoration-[#111827]/80 cursor-pointer hover:opacity-80 transition-opacity"
            >
              Enable Location to track nearby buses
            </button>
          )}
        </div>

        {/* Colorful illustrated skyline & trees */}
        <ChennaiSkylineIllustration className="absolute bottom-0 inset-x-0 w-full h-[108px] pointer-events-none z-10" />
      </div>

      {/* FLOATING VIVID GRADIENT SEARCH PILL */}
      <form onSubmit={handleSearchSubmit} className="relative z-20 -mt-[42px] px-5 mb-5">
        <div className="h-[54px] rounded-full bg-gradient-to-r from-[#df16f2] via-[#ff1e42] to-[#ff5a0e] px-5 flex items-center justify-between gap-3 shadow-[0_8px_20px_rgba(255,30,66,0.28)]">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder='Search "Bus'
            aria-label="Search bus route or destination"
            className="w-full bg-transparent text-white placeholder:text-white/95 font-sans font-medium text-[17px] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search"
            className="text-white shrink-0 p-1 cursor-pointer active:scale-95 transition-transform"
          >
            <Search className="w-[22px] h-[22px] stroke-[2.2]" />
          </button>
        </div>
      </form>

      {/* HORIZONTAL SCROLLABLE 3D TRANSPORT MODE CARDS */}
      <div className="flex gap-2.5 overflow-x-auto no-scrollbar px-5 pb-4 pt-1 shrink-0">
        <button
          type="button"
          onClick={() => onSelectCategory('Bus')}
          className="w-[82px] h-[98px] shrink-0 rounded-[22px] bg-white border border-slate-100/90 shadow-[0_2px_10px_rgba(15,23,42,0.045)] flex flex-col items-center justify-between pt-2 pb-2 overflow-hidden cursor-pointer active:scale-95 transition-transform"
        >
          <img
            src="/assets/icons/mode_bus.png"
            alt="Bus"
            draggable={false}
            className="w-full h-[64px] object-contain object-left select-none pointer-events-none"
          />
          <span className="text-[12.5px] font-semibold text-[#1f2937] leading-none">Bus</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory('Metro')}
          className="w-[82px] h-[98px] shrink-0 rounded-[22px] bg-white border border-slate-100/90 shadow-[0_2px_10px_rgba(15,23,42,0.045)] flex flex-col items-center justify-between pt-2 pb-2 overflow-hidden cursor-pointer active:scale-95 transition-transform"
        >
          <img
            src="/assets/icons/mode_metro.png"
            alt="Metro"
            draggable={false}
            className="w-full h-[64px] object-contain object-left select-none pointer-events-none"
          />
          <span className="text-[12.5px] font-semibold text-[#1f2937] leading-none">Metro</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory('Train')}
          className="w-[82px] h-[98px] shrink-0 rounded-[22px] bg-white border border-slate-100/90 shadow-[0_2px_10px_rgba(15,23,42,0.045)] flex flex-col items-center justify-between pt-2 pb-2 overflow-hidden cursor-pointer active:scale-95 transition-transform"
        >
          <img
            src="/assets/icons/mode_train.png"
            alt="Train"
            draggable={false}
            className="w-full h-[64px] object-contain object-left select-none pointer-events-none"
          />
          <span className="text-[12.5px] font-semibold text-[#1f2937] leading-none">Train</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory('Auto')}
          className="w-[82px] h-[98px] shrink-0 rounded-[22px] bg-white border border-slate-100/90 shadow-[0_2px_10px_rgba(15,23,42,0.045)] flex flex-col items-center justify-between pt-2 pb-2 overflow-hidden cursor-pointer active:scale-95 transition-transform"
        >
          <img
            src="/assets/icons/mode_auto.png"
            alt="Auto"
            draggable={false}
            className="w-full h-[64px] object-contain select-none pointer-events-none"
          />
          <span className="text-[12.5px] font-semibold text-[#1f2937] leading-none">Auto</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory('Premium')}
          className="w-[82px] h-[98px] shrink-0 rounded-[22px] bg-white border border-slate-100/90 shadow-[0_2px_10px_rgba(15,23,42,0.045)] flex flex-col items-center justify-between pt-2 pb-2 px-1 overflow-hidden cursor-pointer active:scale-95 transition-transform"
        >
          <PremiumBus3DIcon className="w-[74px] h-[58px]" />
          <span className="text-[12.5px] font-semibold text-[#1f2937] leading-none">Premium</span>
        </button>
      </div>

      {/* BANNER CAROUSEL CARD + 5 PAGINATION DOTS */}
      <div className="px-4 pt-1 shrink-0">
        <button
          type="button"
          onClick={() => setActiveSlide((prev) => (prev + 1) % BANNER_SLIDES.length)}
          aria-label="Cycle transit banner"
          className="w-full h-[168px] rounded-[22px] bg-[#e9eaec] overflow-hidden relative flex flex-col items-start justify-center p-6 text-left cursor-pointer active:scale-[0.99] transition-transform"
        >
          {BANNER_SLIDES[activeSlide].cleanBlank ? (
            <div className="w-full h-full" />
          ) : (
            <div className="space-y-1.5">
              <span className="inline-block text-[10px] font-extrabold tracking-wider uppercase text-slate-500">
                {BANNER_SLIDES[activeSlide].tag}
              </span>
              <h3 className="text-xl font-bold text-slate-900 leading-snug">
                {BANNER_SLIDES[activeSlide].title}
              </h3>
              <p className="text-xs font-medium text-slate-600 max-w-[260px] leading-relaxed">
                {BANNER_SLIDES[activeSlide].subtitle}
              </p>
            </div>
          )}
        </button>

        <div
          className="flex items-center justify-center gap-2 mt-3.5 mb-4"
          role="tablist"
          aria-label="Banner slides"
        >
          {BANNER_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={activeSlide === idx}
              aria-label={`Slide ${idx + 1}`}
              onClick={() => setActiveSlide(idx)}
              className={`w-[6.5px] h-[6.5px] rounded-full transition-colors cursor-pointer ${
                activeSlide === idx ? 'bg-[#111827]' : 'bg-[#c4c7cc]'
              }`}
            />
          ))}
        </div>
      </div>

      {/* TRACK YOUR BUSES SECTION */}
      <div className="px-5 pt-1 pb-6 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between">
          <h2 className="text-[19px] font-bold text-[#1f2937] tracking-tight">
            Track your buses
          </h2>
          {isTrackingActive && (
            <button
              type="button"
              onClick={() =>
                onOpenTracker(activeStopName ? { stopName: activeStopName } : {})
              }
              className="text-[12.5px] font-bold text-[#0066cc] hover:underline cursor-pointer"
            >
              Open Live Map
            </button>
          )}
        </div>

        <p className="text-[14.5px] font-medium text-[#1f2937]">
          Nearby Stop:{' '}
          <button
            type="button"
            onClick={() => setShowStopPicker(true)}
            className="underline underline-offset-2 font-medium text-[#1f2937] hover:text-[#f04832] transition-colors cursor-pointer"
          >
            {activeStopName
              ? `${activeStopName}${activeStopDistance ? ` (${activeStopDistance})` : ''}`
              : 'Select bus stop'}
          </button>
        </p>

        {locationError && !isTrackingActive && (
          <p className="text-[12px] text-[#c26a0d] font-medium leading-snug">{locationError}</p>
        )}

        {!isTrackingActive ? (
          <div className="pt-3 text-center">
            <button
              type="button"
              onClick={handleEnableLocation}
              className="text-[14.5px] font-medium text-[#1f2937] underline underline-offset-4 decoration-[#1f2937]/75 cursor-pointer hover:text-[#f04832] hover:decoration-[#f04832] transition-colors inline-flex items-center gap-1.5"
            >
              {locationStatus === 'locating' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#1a73e8]" />
                  <span>Getting your GPS location...</span>
                </>
              ) : (
                <span>Enable Location to track nearby buses</span>
              )}
            </button>
          </div>
        ) : (
          <div className="pt-2 space-y-2">
            {nearbyBuses.map((bus) => (
              <button
                key={bus.route}
                type="button"
                onClick={() => onOpenTracker({ routeNo: bus.route })}
                className="w-full bg-white rounded-2xl px-4 py-3 border border-slate-100 shadow-[0_1px_4px_rgba(15,23,42,0.03)] flex items-center justify-between text-left cursor-pointer hover:bg-slate-50 active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
                    <Bus className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900">Route {bus.route}</div>
                    <div className="text-xs text-slate-500 font-medium truncate">
                      To {bus.destination}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 pl-2">
                  <div className="text-xs font-bold text-emerald-600 flex items-center gap-1 justify-end tabular-nums">
                    <Clock className="w-3 h-3" /> {bus.eta}
                  </div>
                  <div className="text-[10.5px] text-slate-400 font-medium">{bus.status}</div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Commute Tools: Smart Sort & Score + Live Voice Translator */}
        {(onOpenSmartScorer || onOpenLiveTranslate) && (
          <div className="pt-5 grid grid-cols-2 gap-2.5">
            {onOpenSmartScorer && (
              <button
                type="button"
                onClick={onOpenSmartScorer}
                className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-[0_2px_8px_rgba(15,23,42,0.04)] text-left flex flex-col gap-2 hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer"
              >
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Scale className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[12.5px] font-bold text-slate-900 leading-tight">
                    Smart Score
                  </div>
                  <div className="text-[10.5px] text-slate-500 font-medium mt-0.5 leading-snug">
                    Sort bus tier &amp; issues
                  </div>
                </div>
              </button>
            )}
            {onOpenLiveTranslate && (
              <button
                type="button"
                onClick={onOpenLiveTranslate}
                className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-[0_2px_8px_rgba(15,23,42,0.04)] text-left flex flex-col gap-2 hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer"
              >
                <div className="w-8 h-8 rounded-xl bg-rose-50 text-[#e11d48] flex items-center justify-center">
                  <Languages className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[12.5px] font-bold text-slate-900 leading-tight">
                    Live Translate
                  </div>
                  <div className="text-[10.5px] text-slate-500 font-medium mt-0.5 leading-snug">
                    Tamil &amp; voice speech
                  </div>
                </div>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bus Stop Selector Bottom Sheet (GPS-sorted when enabled) */}
      <AnimatePresence>
        {showStopPicker && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowStopPicker(false)}
            className="absolute inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-white rounded-t-[28px] p-5 pb-8 max-h-[78%] flex flex-col shadow-2xl"
            >
              <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mb-3 shrink-0" />
              <div className="flex items-center justify-between mb-3 shrink-0">
                <h3 className="text-base font-bold text-slate-900">Select Nearby Bus Stop</h3>
                <button
                  type="button"
                  onClick={() => setShowStopPicker(false)}
                  aria-label="Close stop picker"
                  className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setManualStop(null);
                  onRequestLocation();
                  setShowStopPicker(false);
                }}
                className="mb-3 min-h-[42px] px-3.5 rounded-xl bg-blue-50 text-[#1a73e8] text-[13px] font-bold flex items-center gap-2 cursor-pointer shrink-0"
              >
                <LocateFixed className="w-4 h-4" />
                <span>Use my live GPS location</span>
              </button>

              <div className="relative mb-2 shrink-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={stopSearch}
                  onChange={(e) => setStopSearch(e.target.value)}
                  placeholder="Search Chennai bus stop..."
                  className="w-full h-[40px] rounded-xl bg-[#f4f5f7] pl-9 pr-3 text-[13px] font-medium text-slate-900 outline-none"
                />
              </div>

              <div className="flex-1 overflow-y-auto no-scrollbar divide-y divide-slate-100">
                {filteredPickerStops.map((stop) => (
                  <button
                    key={stop.name}
                    type="button"
                    onClick={() => {
                      setManualStop(stop.name);
                      setShowStopPicker(false);
                      setStopSearch('');
                    }}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left text-sm font-medium text-slate-800 hover:text-[#f04832] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate">{stop.name}</span>
                    </span>
                    {userCoords && stop.distanceKm > 0 && (
                      <span className="text-[11.5px] font-bold text-[#0066cc] tabular-nums shrink-0">
                        {formatDistance(stop.distanceKm)}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
