import React, { useDeferredValue, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowUpDown, IndianRupee, Search, X } from 'lucide-react';
import {
  AC_STAGE_TABLE,
  ALL_MTC_ROUTES,
  DELUXE_STAGE_TABLE,
  MTC_FARE_RANGES,
  MtcCatalogRoute,
  ORDINARY_STAGE_TABLE,
  PINNED_CORRIDORS,
  PinnedCorridorOption,
  ROUTE_CATEGORY_COUNTS,
  ROUTE_CATEGORY_LABELS,
  RouteCategory,
  ServiceTier,
  calculateStageFare,
} from '../data/mtcRoutes';

const ALL_TIERS: ServiceTier[] = ['Normal', 'Express', 'Deluxe', 'AC', 'Premium AC'];
const PAGE_SIZE = 30;

type SheetFilter = RouteCategory | 'all';

interface ChangeBusSheetProps {
  selectedMode: 'pinned' | 'catalog';
  selectedPinnedId: PinnedCorridorOption['id'];
  selectedCatalogId: string | null;
  selectedBus: string;
  serviceTier: ServiceTier;
  reversedByKey: Record<string, boolean>;
  onChangeTier: (tier: ServiceTier) => void;
  onToggleReverse: (key: string) => void;
  onSelectPinned: (corridor: PinnedCorridorOption, busNumber: string) => void;
  onSelectCatalog: (route: MtcCatalogRoute) => void;
  onClose: () => void;
}

export default function ChangeBusSheet({
  selectedMode,
  selectedPinnedId,
  selectedCatalogId,
  selectedBus,
  serviceTier,
  reversedByKey,
  onChangeTier,
  onToggleReverse,
  onSelectPinned,
  onSelectCatalog,
  onClose,
}: ChangeBusSheetProps) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [activeTab, setActiveTab] = useState<SheetFilter>('pinned');
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_SIZE);
  const [showFareChart, setShowFareChart] = useState(false);

  const normalizedQuery = deferredQuery.trim().toLowerCase();

  const filteredPinned = useMemo(() => {
    if (activeTab !== 'pinned' && activeTab !== 'all' && !normalizedQuery) return [];
    if (!normalizedQuery) return PINNED_CORRIDORS;
    return PINNED_CORRIDORS.filter((c) => {
      const hay = `${c.from} ${c.to} ${c.busNumbers.join(' ')}`.toLowerCase();
      return hay.includes(normalizedQuery);
    });
  }, [activeTab, normalizedQuery]);

  const filteredCatalog = useMemo(() => {
    if (activeTab === 'pinned' && !normalizedQuery) return [];
    return ALL_MTC_ROUTES.filter((r) => {
      if (!normalizedQuery && activeTab !== 'all' && r.category !== activeTab) {
        return false;
      }
      if (!normalizedQuery) return true;
      const hay = `${r.routeNo} ${r.origin} ${r.destination} ${r.viaText} ${r.notes || ''}`.toLowerCase();
      return hay.includes(normalizedQuery);
    });
  }, [activeTab, normalizedQuery]);

  const visibleCatalog = useMemo(
    () => filteredCatalog.slice(0, visibleLimit),
    [filteredCatalog, visibleLimit]
  );
  const remainingCount = Math.max(0, filteredCatalog.length - visibleCatalog.length);

  const getPinnedPreviewFare = (corridor: PinnedCorridorOption): number => {
    if (serviceTier === 'Deluxe' && typeof corridor.deluxeFare === 'number') {
      return corridor.deluxeFare;
    }
    return corridor.normalFare;
  };

  const getCatalogPreviewFare = (route: MtcCatalogRoute): number => {
    const effectiveTier = route.availableTiers.includes(serviceTier) ? serviceTier : 'Normal';
    return calculateStageFare(effectiveTier, route.defaultStages);
  };

  const tabs: { id: SheetFilter; label: string }[] = [
    { id: 'pinned', label: 'My Routes' },
    { id: 'all', label: `All (${ALL_MTC_ROUTES.length + PINNED_CORRIDORS.length})` },
    { id: 'regular', label: `Regular (${ROUTE_CATEGORY_COUNTS.regular})` },
    { id: 'letter', label: `Letter (${ROUTE_CATEGORY_COUNTS.letter})` },
    { id: 'cut', label: `Cut (${ROUTE_CATEGORY_COUNTS.cut})` },
    { id: 'extn', label: `EXTN / X (${ROUTE_CATEGORY_COUNTS.extn})` },
    { id: 'small', label: `Small (S) (${ROUTE_CATEGORY_COUNTS.small})` },
    { id: 'secretariat', label: `Secretariat (${ROUTE_CATEGORY_COUNTS.secretariat})` },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.14 }}
      onClick={onClose}
      className="absolute inset-0 z-50 bg-slate-900/55 flex flex-col justify-end"
    >
      <motion.div
        initial={{ y: 40, opacity: 0.85 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-t-[28px] h-[88%] flex flex-col shadow-2xl overflow-hidden will-change-transform"
      >
        {/* Grab handle */}
        <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mt-2.5 mb-1 shrink-0" />

        {/* Sheet Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-slate-100 shrink-0">
          {showFareChart ? (
            <button
              type="button"
              onClick={() => setShowFareChart(false)}
              className="min-h-[40px] inline-flex items-center gap-1.5 text-[14px] font-bold text-slate-900 cursor-pointer active:scale-95 transition-transform"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.3]" />
              <span>Back to Routes</span>
            </button>
          ) : (
            <h3 className="text-[16px] font-bold text-slate-900 whitespace-nowrap">
              Select Bus Route
            </h3>
          )}

          <div className="flex items-center gap-2 shrink-0">
            {!showFareChart && (
              <button
                type="button"
                onClick={() => setShowFareChart(true)}
                className="min-h-[38px] px-3 rounded-full bg-[#f4f5f7] hover:bg-slate-200/80 text-slate-800 text-[12px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer active:scale-95 transition-transform"
              >
                <IndianRupee className="w-3.5 h-3.5" />
                <span>Fare Chart</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close route picker"
              className="w-10 h-10 rounded-full bg-[#f4f5f7] hover:bg-slate-200/80 text-slate-700 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
            >
              <X className="w-5 h-5 stroke-[2.2]" />
            </button>
          </div>
        </div>

        {/* === FARE CHART VIEW === */}
        {showFareChart ? (
          <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-4 space-y-5 pb-8 text-slate-800">
            <div>
              <h4 className="text-[14px] font-bold text-slate-900 mb-2">
                MTC Fare Ranges at a Glance (2025–2026)
              </h4>
              <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden">
                {MTC_FARE_RANGES.map((item) => (
                  <div key={item.tier} className="px-3.5 py-2.5 bg-white">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-slate-900">
                        {item.label}
                      </span>
                      <span className="text-[13px] font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        ₹{item.minFare} – ₹{item.maxFare}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#70757a] mt-0.5 leading-snug">
                      {item.note}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-[14px] font-bold text-slate-900 mb-1.5">
                Ordinary (Normal) Stage Chart
              </h4>
              <p className="text-[11.5px] text-[#70757a] mb-2">
                Women and transgender persons travel free on Ordinary, Express, and Deluxe city buses under the Vettri Payanam scheme (AC excluded).
              </p>
              <div className="grid grid-cols-4 gap-2">
                {ORDINARY_STAGE_TABLE.map((row) => (
                  <div
                    key={row.stages}
                    className="bg-[#f4f5f7] rounded-xl py-2 px-2 text-center tabular-nums"
                  >
                    <p className="text-[10.5px] font-medium text-[#70757a]">
                      Stage {row.stages}
                    </p>
                    <p className="text-[14px] font-bold text-slate-900 mt-0.5">
                      ₹{row.fare}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-[14px] font-bold text-slate-900 mb-1.5">
                Deluxe Stage Milestones
              </h4>
              <p className="text-[11.5px] text-[#70757a] mb-2">
                Roughly double Ordinary fare plus ₹1 (overall range ₹11 – ₹49).
              </p>
              <div className="grid grid-cols-4 gap-2">
                {DELUXE_STAGE_TABLE.map((row) => (
                  <div
                    key={row.stage}
                    className="bg-[#f4f5f7] rounded-xl py-2 px-2 text-center tabular-nums"
                  >
                    <p className="text-[10.5px] font-medium text-[#70757a]">
                      Stage {row.stage}
                    </p>
                    <p className="text-[14px] font-bold text-slate-900 mt-0.5">
                      ₹{row.fare}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-[14px] font-bold text-slate-900 mb-1.5">
                AC (Volvo / Standard AC) Stage Chart
              </h4>
              <div className="grid grid-cols-4 gap-2">
                {AC_STAGE_TABLE.map((row) => (
                  <div
                    key={row.stage}
                    className="bg-[#f4f5f7] rounded-xl py-2 px-2 text-center tabular-nums"
                  >
                    <p className="text-[10.5px] font-medium text-[#70757a]">
                      Stage {row.stage}
                    </p>
                    <p className="text-[14px] font-bold text-slate-900 mt-0.5">
                      ₹{row.fare}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#f4f5f7] rounded-2xl p-3.5 text-[12px] text-slate-700 leading-relaxed">
              <strong className="text-slate-900">Premium AC e-Bus:</strong> Low-floor electric AC buses operate on select key corridors with fares ranging from{' '}
              <span className="font-bold tabular-nums">₹50 – ₹150</span>.
            </div>
          </div>
        ) : (
          <>
            {/* Sticky Search + Filter + Service Tier Bar */}
            <div className="px-4 pt-3 pb-2 space-y-2.5 shrink-0 border-b border-slate-100">
              {/* Search Box */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setVisibleLimit(PAGE_SIZE);
                  }}
                  placeholder="Search route no., stop, or area (e.g. 570S, Velachery)"
                  className="w-full h-[42px] pl-10 pr-9 rounded-[14px] bg-[#f4f5f7] text-[13.5px] font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-slate-900/15"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setVisibleLimit(PAGE_SIZE);
                    }}
                    aria-label="Clear search"
                    className="w-7 h-7 rounded-full hover:bg-slate-200 text-slate-500 flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Category Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {tabs.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.id);
                        setVisibleLimit(PAGE_SIZE);
                      }}
                      className={`min-h-[34px] px-3 rounded-full text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'bg-[#f4f5f7] text-slate-600 hover:bg-slate-200/80'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Service Tier Switcher */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {ALL_TIERS.map((tier) => {
                  const active = serviceTier === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => onChangeTier(tier)}
                      className={`min-h-[34px] px-3 rounded-[10px] text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                        active
                          ? 'bg-[#0066cc] text-white shadow-xs'
                          : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {tier}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Route List */}
            <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-8">
              {/* Pinned Custom South Chennai Corridors */}
              {filteredPinned.length > 0 && (
                <div className="pt-2 divide-y divide-slate-100">
                  {activeTab === 'all' && (
                    <p className="text-[11px] font-bold text-[#70757a] pt-2 pb-1">
                      Your Pinned South Chennai Routes
                    </p>
                  )}
                  {filteredPinned.map((corridor) => {
                    const corridorReversed = !!reversedByKey[corridor.id];
                    const origin = corridorReversed ? corridor.to : corridor.from;
                    const dest = corridorReversed ? corridor.from : corridor.to;
                    const hasDeluxe = typeof corridor.deluxeFare === 'number';
                    const previewFare = getPinnedPreviewFare(corridor);

                    return (
                      <div key={corridor.id} className="py-3.5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[14.5px] font-semibold text-slate-900 leading-snug">
                              {origin} → {dest}
                            </p>
                            <p className="text-[12px] text-[#70757a] tabular-nums mt-0.5">
                              {hasDeluxe ? (
                                <>
                                  Normal ₹{corridor.normalFare} · Deluxe ₹{corridor.deluxeFare}
                                </>
                              ) : (
                                <>Normal only · ₹{corridor.normalFare}</>
                              )}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[16px] font-bold text-slate-900 tabular-nums">
                              ₹{previewFare}
                            </span>
                            <button
                              type="button"
                              onClick={() => onToggleReverse(corridor.id)}
                              aria-label={`Reverse ${origin} to ${dest}`}
                              title="Reverse direction"
                              className="w-10 h-10 rounded-full bg-[#f4f5f7] hover:bg-slate-200/80 text-slate-700 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
                            >
                              <ArrowUpDown className="w-4 h-4 stroke-[2.2]" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {corridor.busNumbers.map((busNo) => {
                            const isSelected =
                              selectedMode === 'pinned' &&
                              selectedPinnedId === corridor.id &&
                              selectedBus === busNo;
                            return (
                              <button
                                key={busNo}
                                type="button"
                                onClick={() => onSelectPinned(corridor, busNo)}
                                className={`min-h-[44px] px-4 rounded-[12px] text-[13.5px] font-bold whitespace-nowrap shrink-0 transition-all active:scale-95 cursor-pointer ${
                                  isSelected
                                    ? 'bg-slate-900 text-white shadow-sm'
                                    : 'bg-[#f4f5f7] text-slate-900 hover:bg-slate-200/80'
                                }`}
                              >
                                {busNo}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Full MTC Catalog Routes */}
              {filteredCatalog.length > 0 && (
                <div className="pt-2 divide-y divide-slate-100">
                  {filteredPinned.length > 0 && (
                    <p className="text-[11px] font-bold text-[#70757a] pt-3 pb-1">
                      Official MTC Master Routes ({filteredCatalog.length})
                    </p>
                  )}
                  {visibleCatalog.map((route) => {
                    const isRev = !!reversedByKey[route.id];
                    const origin = isRev ? route.destination : route.origin;
                    const dest = isRev ? route.origin : route.destination;
                    const isSelected =
                      selectedMode === 'catalog' && selectedCatalogId === route.id;
                    const previewFare = getCatalogPreviewFare(route);
                    const tierShown = route.availableTiers.includes(serviceTier)
                      ? serviceTier
                      : 'Normal';
                    const totalStopCount = route.via.length + 2;

                    return (
                      <div
                        key={route.id}
                        style={{ contentVisibility: 'auto', containIntrinsicSize: '74px' }}
                        className="py-3 flex items-center justify-between gap-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectCatalog(route)}
                          className="flex items-start gap-2.5 text-left min-w-0 flex-1 cursor-pointer active:opacity-75 transition-opacity"
                        >
                          <span
                            className={`min-w-[68px] min-h-[44px] px-2 rounded-[12px] text-[13px] font-bold flex items-center justify-center shrink-0 whitespace-nowrap tabular-nums ${
                              isSelected
                                ? 'bg-slate-900 text-white'
                                : 'bg-[#f4f5f7] text-slate-900'
                            }`}
                          >
                            {route.routeNo}
                          </span>
                          <span className="min-w-0 flex-1 pt-0.5">
                            <span className="block text-[13.5px] font-semibold text-slate-900 leading-snug truncate">
                              {origin} → {dest}
                            </span>
                            <span className="block text-[11.5px] text-[#70757a] leading-snug line-clamp-2 mt-0.5">
                              {route.via.length > 0
                                ? `Via ${isRev ? [...route.via].reverse().join(', ') : route.via.join(', ')}`
                                : route.viaText}
                            </span>
                            {route.notes && (
                              <span className="block text-[10.5px] text-slate-500 leading-snug line-clamp-1 mt-0.5 italic">
                                {route.notes}
                              </span>
                            )}
                            <span className="block text-[11px] text-slate-500 mt-0.5 tabular-nums">
                              {ROUTE_CATEGORY_LABELS[route.category]} · {tierShown} · {totalStopCount} stops
                            </span>
                          </span>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[14.5px] font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            ₹{previewFare}
                          </span>
                          <button
                            type="button"
                            onClick={() => onToggleReverse(route.id)}
                            aria-label={`Reverse ${route.routeNo}`}
                            title="Reverse direction"
                            className="w-9 h-9 rounded-full bg-[#f4f5f7] hover:bg-slate-200/80 text-slate-600 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
                          >
                            <ArrowUpDown className="w-3.5 h-3.5 stroke-[2.2]" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {remainingCount > 0 && (
                    <div className="py-3 text-center">
                      <button
                        type="button"
                        onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                        className="min-h-[42px] px-5 rounded-full bg-[#f4f5f7] hover:bg-slate-200/80 text-slate-800 text-[12.5px] font-semibold tabular-nums cursor-pointer active:scale-95 transition-transform"
                      >
                        Show more routes ({remainingCount} remaining)
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Empty state */}
              {filteredPinned.length === 0 && filteredCatalog.length === 0 && (
                <div className="py-14 text-center space-y-2">
                  <p className="text-[14px] font-semibold text-slate-800">
                    No buses found for &ldquo;{query}&rdquo;
                  </p>
                  <p className="text-[12px] text-[#70757a]">
                    Try searching a route number like 21G, 515, S82, or a stop like Velachery.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setActiveTab('all');
                    }}
                    className="mt-2 min-h-[40px] px-4 rounded-full bg-slate-900 text-white text-[12.5px] font-semibold cursor-pointer"
                  >
                    Browse all routes
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
