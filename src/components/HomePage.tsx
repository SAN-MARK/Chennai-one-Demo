import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, MapPin, X, Bus, Clock, CheckCircle2 } from 'lucide-react';
import {
  Bus3DIcon,
  Metro3DIcon,
  Train3DIcon,
  Auto3DIcon,
  PremiumBus3DIcon,
  ChennaiSkylineIllustration,
} from './TransitIllustrations';

interface HomePageProps {
  onSelectCategory: (category: string) => void;
  onNavigateToTab: (tab: any) => void;
}

const CHENNAI_STOPS = [
  'Tambaram West Bus Stand',
  'Sholinganallur P.U. Office',
  'Velachery Vijayanagar',
  'Medavakkam Rd Junction',
  'Guindy Estate',
  'Broadway Terminal',
  'Adyar Depot',
  'T. Nagar Terminus',
];

const NEARBY_BUSES = [
  { route: '21G', destination: 'Broadway', eta: '3 min', status: 'Arriving' },
  { route: '102', destination: 'Kelambakkam', eta: '7 min', status: 'On Time' },
  { route: '19B', destination: 'Saidapet', eta: '12 min', status: 'On Time' },
];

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
    subtitle: 'Follow 21G, 102, 19B & 570 corridors in real time.',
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

export default function HomePage({ onSelectCategory, onNavigateToTab }: HomePageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);
  const [locationEnabled, setLocationEnabled] = useState(false);
  const [selectedStop, setSelectedStop] = useState<string | null>(null);
  const [showStopPicker, setShowStopPicker] = useState(false);

  const handleEnableLocation = () => {
    setLocationEnabled(true);
    if (!selectedStop) {
      setSelectedStop('Tambaram West Bus Stand');
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigateToTab('live');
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
          {/* Base land tint */}
          <rect width="420" height="250" fill="#eef4fa" />
          {/* Soft cream building footprints */}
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
          {/* Subtle roads */}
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

        {/* Soft sky-cyan gradient wash matching the screenshot */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-white/10 via-[#b7ecff]/70 to-[#9be3ff]"
        />

        {/* Subtle centered action link inside map area */}
        <div className="relative z-10 flex items-center justify-center h-[160px] pt-8 px-4 text-center">
          {locationEnabled ? (
            <button
              type="button"
              onClick={() => onNavigateToTab('live')}
              className="inline-flex items-center gap-1.5 bg-white/85 backdrop-blur-sm px-3.5 py-1.5 rounded-full text-[13px] font-semibold text-slate-900 shadow-xs cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Tracking buses near {selectedStop}</span>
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

        {/* Colorful illustrated skyline & green/teal/yellow trees along the bottom */}
        <ChennaiSkylineIllustration className="absolute bottom-0 inset-x-0 w-full h-[108px] pointer-events-none z-10" />
      </div>

      {/* FLOATING VIVID GRADIENT SEARCH PILL OVERLAPPING SKYLINE */}
      <form
        onSubmit={handleSearchSubmit}
        className="relative z-20 -mt-[42px] px-5 mb-5"
      >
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
        {/* 1. Bus */}
        <button
          type="button"
          onClick={() => onSelectCategory('Bus')}
          className="w-[84px] h-[104px] shrink-0 rounded-[20px] bg-white border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.045)] flex flex-col items-center justify-between pt-2.5 pb-2 px-1 cursor-pointer active:scale-95 transition-transform"
        >
          <Bus3DIcon className="w-[74px] h-[58px]" />
          <span className="text-[12.5px] font-semibold text-slate-900 leading-none">Bus</span>
        </button>

        {/* 2. Metro */}
        <button
          type="button"
          onClick={() => onSelectCategory('Metro')}
          className="w-[84px] h-[104px] shrink-0 rounded-[20px] bg-white border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.045)] flex flex-col items-center justify-between pt-2.5 pb-2 px-1 cursor-pointer active:scale-95 transition-transform"
        >
          <Metro3DIcon className="w-[76px] h-[58px]" />
          <span className="text-[12.5px] font-semibold text-slate-900 leading-none">Metro</span>
        </button>

        {/* 3. Train */}
        <button
          type="button"
          onClick={() => onSelectCategory('Train')}
          className="w-[84px] h-[104px] shrink-0 rounded-[20px] bg-white border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.045)] flex flex-col items-center justify-between pt-2.5 pb-2 px-1 cursor-pointer active:scale-95 transition-transform"
        >
          <Train3DIcon className="w-[76px] h-[58px]" />
          <span className="text-[12.5px] font-semibold text-slate-900 leading-none">Train</span>
        </button>

        {/* 4. Auto */}
        <button
          type="button"
          onClick={() => onSelectCategory('Auto')}
          className="w-[84px] h-[104px] shrink-0 rounded-[20px] bg-white border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.045)] flex flex-col items-center justify-between pt-2.5 pb-2 px-1 cursor-pointer active:scale-95 transition-transform"
        >
          <Auto3DIcon className="w-[70px] h-[58px]" />
          <span className="text-[12.5px] font-semibold text-slate-900 leading-none">Auto</span>
        </button>

        {/* 5. Premium Bus (peeking on right edge just like screenshot) */}
        <button
          type="button"
          onClick={() => onSelectCategory('Premium')}
          className="w-[84px] h-[104px] shrink-0 rounded-[20px] bg-white border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.045)] flex flex-col items-center justify-between pt-2.5 pb-2 px-1 cursor-pointer active:scale-95 transition-transform"
        >
          <PremiumBus3DIcon className="w-[74px] h-[58px]" />
          <span className="text-[12.5px] font-semibold text-slate-900 leading-none">Premium</span>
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

        {/* 5 Pagination Dots */}
        <div className="flex items-center justify-center gap-2 mt-3.5 mb-4" role="tablist" aria-label="Banner slides">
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
        <h2 className="text-[19px] font-bold text-[#1f2937] tracking-tight">
          Track your buses
        </h2>

        <p className="text-[14.5px] font-medium text-[#1f2937]">
          Nearby Stop:{' '}
          <button
            type="button"
            onClick={() => setShowStopPicker(true)}
            className="underline underline-offset-2 font-medium text-[#1f2937] hover:text-[#f04832] transition-colors cursor-pointer"
          >
            {selectedStop || 'Select bus stop'}
          </button>
        </p>

        {!locationEnabled ? (
          <div className="pt-3 text-center">
            <button
              type="button"
              onClick={handleEnableLocation}
              className="text-[14.5px] font-medium text-[#1f2937] underline underline-offset-4 decoration-[#1f2937]/75 cursor-pointer hover:text-[#f04832] hover:decoration-[#f04832] transition-colors"
            >
              Enable Location to track nearby buses
            </button>
          </div>
        ) : (
          <div className="pt-2 space-y-2">
            {NEARBY_BUSES.map((bus) => (
              <button
                key={bus.route}
                type="button"
                onClick={() => onNavigateToTab('live')}
                className="w-full bg-white rounded-2xl px-4 py-3 border border-slate-100 shadow-[0_1px_4px_rgba(15,23,42,0.03)] flex items-center justify-between text-left cursor-pointer hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
                    <Bus className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">Route {bus.route}</div>
                    <div className="text-xs text-slate-500 font-medium">To {bus.destination}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-emerald-600 flex items-center gap-1 justify-end">
                    <Clock className="w-3 h-3" /> {bus.eta}
                  </div>
                  <div className="text-[10.5px] text-slate-400 font-medium">{bus.status}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bus Stop Selector Bottom Sheet */}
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
              className="w-full bg-white rounded-t-[28px] p-5 pb-8 max-h-[70%] overflow-y-auto no-scrollbar shadow-2xl"
            >
              <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mb-4" />
              <div className="flex items-center justify-between mb-3">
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
              <div className="divide-y divide-slate-100">
                {CHENNAI_STOPS.map((stop) => (
                  <button
                    key={stop}
                    type="button"
                    onClick={() => {
                      setSelectedStop(stop);
                      setLocationEnabled(true);
                      setShowStopPicker(false);
                    }}
                    className="w-full py-3.5 flex items-center gap-3 text-left text-sm font-medium text-slate-800 hover:text-[#f04832] transition-colors cursor-pointer"
                  >
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">{stop}</span>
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
