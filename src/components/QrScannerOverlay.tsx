import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import jsQR from 'jsqr';
import {
  ArrowLeft,
  Bus,
  Camera,
  ChevronDown,
  Delete,
  Minus,
  Pencil,
  Plus,
  QrCode,
  Search,
  User,
  X,
} from 'lucide-react';
import DigitalTicketModal from './DigitalTicketModal';
import { TicketItem } from './TicketSimulator';
import ChangeBusSheet from './ChangeBusSheet';
import {
  ALL_MTC_ROUTES,
  MtcCatalogRoute,
  PINNED_CORRIDORS,
  PinnedCorridorOption,
  ServiceTier,
  calculateStageFare,
  getCatalogRouteById,
  getStopsListForRoute,
} from '../data/mtcRoutes';

export interface BookedBusTicketInfo {
  id: string;
  ticketCodeId: string;
  busCode: string;
  routeNumber: string;
  tier: string;
  passengers: number;
  source: string;
  destination: string;
  price: number;
  expiresAt: number;
  date: string;
  time: string;
}

interface QrScannerOverlayProps {
  initialMode?: 'otp' | 'scan';
  onClose: () => void;
  onSuccess?: (ticketInfo: BookedBusTicketInfo) => void;
}

type BookingStep = 'code' | 'route' | 'stops' | 'search' | 'ticket';
type StopEditTarget = 'source' | 'destination';
type PinnedCorridorId = PinnedCorridorOption['id'];

const LETTER_PREFIXES = ['I', 'S', 'J', 'K', 'L'] as const;
const DIGIT_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
] as const;

const INITIAL_REVERSED_MAP: Record<string, boolean> = {
  'sithalapakkam-medavakkam': true,
  'medavakkam-west-tambaram': false,
  'medavakkam-east-tambaram': false,
  'west-tambaram-mannivakkam': false,
};

const PREFIX_DEFAULTS: Record<string, { corridorId: PinnedCorridorId; busNumber: string }> = {
  I: { corridorId: 'sithalapakkam-medavakkam', busNumber: '51B' },
  S: { corridorId: 'medavakkam-west-tambaram', busNumber: '99' },
  J: { corridorId: 'medavakkam-east-tambaram', busNumber: '95' },
  K: { corridorId: 'west-tambaram-mannivakkam', busNumber: '579A' },
  L: { corridorId: 'west-tambaram-mannivakkam', busNumber: '55x' },
};

const getCorridorById = (id: PinnedCorridorId): PinnedCorridorOption =>
  PINNED_CORRIDORS.find((c) => c.id === id) || PINNED_CORRIDORS[1];

const formatTierLabel = (tier: ServiceTier): string =>
  tier === 'Normal' ? 'ORDINARY' : tier.toUpperCase();

/** Small blue MTC OTP sticker badge ("****") matching frames 1–7 */
const BlueOtpStickerSvg = () => (
  <svg viewBox="0 0 92 52" className="w-[82px] h-[46px] shrink-0" aria-hidden="true">
    <defs>
      <linearGradient id="otpCardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#1458e6" />
        <stop offset="65%" stopColor="#2563eb" />
        <stop offset="100%" stopColor="#3b82f6" />
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="92" height="52" rx="10" fill="url(#otpCardGrad)" />
    <path d="M62 4 C82 10 88 26 78 46 L92 52 L92 0 Z" fill="#60a5fa" opacity="0.32" />
    <circle cx="80" cy="26" r="19" fill="none" stroke="#93c5fd" strokeWidth="6" opacity="0.4" />
    <g fill="#ffffff" fontSize="18" fontWeight="900" fontFamily="system-ui, sans-serif">
      <text x="11" y="33">*</text>
      <text x="25" y="33">*</text>
      <text x="39" y="33">*</text>
      <text x="53" y="33">*</text>
    </g>
  </svg>
);

/** Compact illustrated Thiruvalluvar emblem for the Thirukkural quote pill */
const ThiruvalluvarAvatarSvg = () => (
  <svg viewBox="0 0 44 48" className="w-[34px] h-[38px] shrink-0" aria-hidden="true">
    <circle cx="22" cy="40" r="12" fill="#fff7ed" />
    <path d="M10 44 C10 31 15 26 22 26 C29 26 34 31 34 44 Z" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1" />
    <path d="M15 28 L31 40 L27 44 L13 31 Z" fill="#fb923c" opacity="0.85" />
    <rect x="20" y="34" width="14" height="6" rx="2" fill="#fcd34d" stroke="#d97706" strokeWidth="0.7" transform="rotate(-14 27 37)" />
    <ellipse cx="22" cy="17" rx="6.5" ry="7.2" fill="#f4b183" />
    <circle cx="22" cy="8.5" r="4" fill="#374151" />
    <path d="M16 14 C16 8.5 28 8.5 28 14 C28 12 16 12 16 14 Z" fill="#374151" />
    <path d="M16 19 C16 26 22 29 22 29 C22 29 28 26 28 19 C26 22 18 22 16 19 Z" fill="#1f2937" />
    <line x1="18.5" y1="14" x2="25.5" y2="14" stroke="#ffffff" strokeWidth="1" />
  </svg>
);

/** Peeking Red 3D MTC Bus illustration matching frames 8–9 */
const RedBus3DIcon: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 80 72" className={className} aria-hidden="true">
    <ellipse cx="44" cy="64" rx="28" ry="5" fill="rgba(17,24,39,0.12)" />
    <path
      d="M18 18 C18 11, 24 8, 34 8 L66 8 C73 8, 76 12, 76 19 L76 50 C76 55, 72 58, 66 58 L24 58 C20 58, 18 55, 18 50 Z"
      fill="#DC2626"
    />
    <path
      d="M22 12 L68 12 C72 12, 74 14, 74 17 L20 17 C20 14, 21 12, 22 12 Z"
      fill="#EF4444"
    />
    <rect x="21" y="19" width="38" height="19" rx="4" fill="#1E293B" />
    <path d="M24 22 L38 22 L31 35 L24 35 Z" fill="#334155" opacity="0.65" />
    <path d="M62 18 L76 18 L76 52 L62 56 Z" fill="#B91C1C" />
    <rect x="22" y="45" width="7" height="4.5" rx="2" fill="#FEF08A" />
    <rect x="50" y="45" width="7" height="4.5" rx="2" fill="#FEF08A" />
    <rect x="33" y="45" width="13" height="4" rx="1.5" fill="#991B1B" />
    <rect x="19" y="53" width="42" height="5" rx="2" fill="#1F2937" />
    <circle cx="29" cy="59" r="5.5" fill="#111827" />
    <circle cx="29" cy="59" r="2.2" fill="#9CA3AF" />
    <circle cx="54" cy="59" r="5.5" fill="#111827" />
    <circle cx="54" cy="59" r="2.2" fill="#9CA3AF" />
  </svg>
);

export const QrScannerOverlay: React.FC<QrScannerOverlayProps> = ({
  initialMode = 'otp',
  onClose,
  onSuccess,
}) => {
  const [isScanningQr, setIsScanningQr] = useState(initialMode === 'scan');
  const [cameraActive, setCameraActive] = useState(false);
  const [step, setStep] = useState<BookingStep>('code');
  const [codeChars, setCodeChars] = useState<string[]>([]);
  const [prefixHint, setPrefixHint] = useState(false);

  // Route & Stop State connected directly to mtcRoutes.ts
  const [selectedMode, setSelectedMode] = useState<'pinned' | 'catalog'>('catalog');
  const [selectedCorridorId, setSelectedCorridorId] = useState<PinnedCorridorId>(
    'medavakkam-west-tambaram'
  );
  const [selectedCatalogId, setSelectedCatalogId] = useState<string | null>(() => {
    const maa2 = ALL_MTC_ROUTES.find((r) => r.routeNo.toUpperCase() === 'MAA2');
    return maa2?.id || null;
  });
  const [selectedBus, setSelectedBus] = useState<string>('MAA2');
  const [serviceTier, setServiceTier] = useState<ServiceTier>('AC');
  const [selectedStages, setSelectedStages] = useState<number>(3);
  const [reversedByKey, setReversedByKey] = useState<Record<string, boolean>>(
    INITIAL_REVERSED_MAP
  );
  const [customFromStop, setCustomFromStop] = useState<string>('');
  const [customToStop, setCustomToStop] = useState<string>('');
  const [passengers, setPassengers] = useState<number>(1);
  const [showChangeBusSheet, setShowChangeBusSheet] = useState<boolean>(false);
  const [bookedTicketItem, setBookedTicketItem] = useState<TicketItem | null>(null);

  // Visual highlight & search state for Steps 2 & 4
  const [routeFocus, setRouteFocus] = useState<'none' | 'route' | 'cta'>('none');
  const [stopEditTarget, setStopEditTarget] = useState<StopEditTarget>('destination');
  const [stopSearchQuery, setStopSearchQuery] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const hasPrefix = codeChars.length >= 1 && LETTER_PREFIXES.includes(codeChars[0] as any);
  const isCodeComplete = codeChars.length === 5;
  const activeCorridor = getCorridorById(selectedCorridorId);
  const activeCatalogRoute =
    selectedMode === 'catalog' && selectedCatalogId
      ? getCatalogRouteById(selectedCatalogId) || null
      : null;

  // Match catalog route by bus number even when in pinned mode so Stop Search always has full stop lists
  const companionCatalogRoute = useMemo<MtcCatalogRoute | null>(() => {
    if (activeCatalogRoute) return activeCatalogRoute;
    const normalized = selectedBus.trim().toUpperCase();
    return (
      ALL_MTC_ROUTES.find((r) => r.routeNo.toUpperCase() === normalized) ||
      ALL_MTC_ROUTES.find((r) => normalized.startsWith(r.routeNo.toUpperCase())) ||
      null
    );
  }, [activeCatalogRoute, selectedBus]);

  const activeRouteKey = activeCatalogRoute ? activeCatalogRoute.id : activeCorridor.id;
  const isReversed = !!reversedByKey[activeRouteKey];

  const availableTiers: ServiceTier[] = activeCatalogRoute
    ? activeCatalogRoute.availableTiers
    : typeof activeCorridor.deluxeFare === 'number'
      ? ['Normal', 'Deluxe']
      : ['Normal'];

  const effectiveTier: ServiceTier = availableTiers.includes(serviceTier)
    ? serviceTier
    : 'Normal';

  const routeStopsList = useMemo(() => {
    if (activeCatalogRoute) {
      return getStopsListForRoute(activeCatalogRoute, isReversed);
    }
    const pinnedEndpoints = isReversed
      ? [activeCorridor.to, activeCorridor.from]
      : [activeCorridor.from, activeCorridor.to];
    const extraStops = companionCatalogRoute
      ? getStopsListForRoute(companionCatalogRoute, isReversed)
      : [];
    const merged: string[] = [];
    for (const s of [...pinnedEndpoints, ...extraStops]) {
      if (s && !merged.some((existing) => existing.toLowerCase() === s.toLowerCase())) {
        merged.push(s);
      }
    }
    return merged;
  }, [activeCatalogRoute, companionCatalogRoute, activeCorridor, isReversed]);

  const boardingStop = useMemo(() => {
    if (customFromStop) return customFromStop;
    if (activeCatalogRoute) {
      return isReversed ? activeCatalogRoute.destination : activeCatalogRoute.origin;
    }
    return isReversed ? activeCorridor.to : activeCorridor.from;
  }, [customFromStop, activeCatalogRoute, activeCorridor, isReversed]);

  const dropStop = useMemo(() => {
    if (customToStop) return customToStop;
    if (activeCatalogRoute) {
      return isReversed ? activeCatalogRoute.origin : activeCatalogRoute.destination;
    }
    return isReversed ? activeCorridor.from : activeCorridor.to;
  }, [customToStop, activeCatalogRoute, activeCorridor, isReversed]);

  const routeTerminus = useMemo(() => {
    if (activeCatalogRoute) {
      return isReversed ? activeCatalogRoute.origin : activeCatalogRoute.destination;
    }
    return isReversed ? activeCorridor.from : activeCorridor.to;
  }, [activeCatalogRoute, activeCorridor, isReversed]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  /**
   * Resolves a 5-character bus board code against the existing mtcRoutes.ts catalog & pinned corridors.
   */
  const resolveRouteForCode = useCallback(
    (chars: string[]) => {
      const fullCode = chars.join('').toUpperCase();
      const prefix = chars[0] && PREFIX_DEFAULTS[chars[0]] ? chars[0] : 'K';
      const digits = fullCode.slice(1);

      setCodeChars(chars);
      setIsScanningQr(false);
      stopCamera();

      // 1. K5402 or K54xx -> MAA2 AC from existing ALL_MTC_ROUTES
      const maa2Route = ALL_MTC_ROUTES.find((r) => r.routeNo.toUpperCase() === 'MAA2');
      if ((fullCode === 'K5402' || digits.startsWith('54')) && maa2Route) {
        setSelectedMode('catalog');
        setSelectedCatalogId(maa2Route.id);
        setSelectedBus(maa2Route.routeNo);
        setServiceTier('AC');
        setSelectedStages(3); // Stage 3 AC = ₹20 via calculateStageFare('AC', 3)
        setCustomFromStop('');
        setCustomToStop('Sholinganallur');
        setPassengers(1);
        setRouteFocus('none');
        setStep('route');
        return;
      }

      // 2. Match numeric route prefixes inside ALL_MTC_ROUTES (e.g. 45 -> 45A, 570 -> 570, 21 -> 21G, 102 -> 102, 37 -> 37)
      const routeHint =
        digits.startsWith('45')
          ? '45A'
          : digits.startsWith('570')
            ? '570'
            : digits.startsWith('21')
              ? '21G'
              : digits.startsWith('102')
                ? '102'
                : digits.startsWith('37')
                  ? '37'
                  : null;

      if (routeHint) {
        const matchedCatalog = ALL_MTC_ROUTES.find(
          (r) => r.routeNo.toUpperCase() === routeHint
        );
        if (matchedCatalog) {
          setSelectedMode('catalog');
          setSelectedCatalogId(matchedCatalog.id);
          setSelectedBus(matchedCatalog.routeNo);
          setServiceTier(matchedCatalog.availableTiers[0] || 'Normal');
          setSelectedStages(matchedCatalog.defaultStages);
          setCustomFromStop('');
          setCustomToStop('');
          setPassengers(1);
          setRouteFocus('none');
          setStep('route');
          return;
        }
      }

      // 3. Default pinned South Chennai corridor mapping by prefix (I / S / J / K / L)
      const mapping = PREFIX_DEFAULTS[prefix];
      const corridor = getCorridorById(mapping.corridorId);
      setSelectedMode('pinned');
      setSelectedCatalogId(null);
      setSelectedCorridorId(mapping.corridorId);
      setSelectedBus(mapping.busNumber);
      setServiceTier((prev) =>
        corridor.deluxeFare && prev === 'Deluxe' ? 'Deluxe' : 'Normal'
      );
      setCustomFromStop('');
      setCustomToStop('');
      setPassengers(1);
      setRouteFocus('none');
      setStep('route');
    },
    [stopCamera]
  );

  // Live camera preview + jsQR scanning on Step 1 & 2
  useEffect(() => {
    if (!isScanningQr || (step !== 'code' && step !== 'route')) {
      stopCamera();
      return;
    }

    let cancelled = false;
    let rafId = 0;

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraActive(false);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraActive(true);

        const tick = () => {
          if (cancelled || !videoRef.current || !canvasRef.current) return;
          const video = videoRef.current;
          if (video.readyState === video.HAVE_ENOUGH_DATA) {
            const canvas = canvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const decoded = jsQR(imgData.data, imgData.width, imgData.height);
              if (decoded?.data) {
                const match = decoded.data.toUpperCase().match(/([ISJKL])\s*(\d{4})/);
                const parsed = match
                  ? [match[1], ...match[2].split('')]
                  : ['K', '5', '4', '0', '2'];
                resolveRouteForCode(parsed);
                return;
              }
            }
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch {
        setCameraActive(false);
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      stopCamera();
    };
  }, [isScanningQr, step, stopCamera, resolveRouteForCode]);

  const handlePrefixTap = (letter: string) => {
    setPrefixHint(false);
    setCodeChars((prev) => (prev.length === 0 ? [letter] : [letter, ...prev.slice(1, 5)]));
    if (step === 'route') {
      setStep('code');
      setRouteFocus('none');
    }
  };

  const handleDigitTap = (digit: string) => {
    if (!hasPrefix) {
      setPrefixHint(true);
      setTimeout(() => setPrefixHint(false), 1200);
      return;
    }
    if (codeChars.length >= 5) return;
    setCodeChars((prev) => [...prev, digit]);
    if (step === 'route') {
      setStep('code');
      setRouteFocus('none');
    }
  };

  const handleClear = () => {
    setCodeChars([]);
    setPrefixHint(false);
    setStep('code');
    setRouteFocus('none');
  };

  const handleBackspace = () => {
    if (codeChars.length === 0) return;
    setCodeChars((prev) => prev.slice(0, -1));
    if (step === 'route') {
      setStep('code');
      setRouteFocus('none');
    }
  };

  // Physical keyboard typing support on Step 1 & 2
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((step !== 'code' && step !== 'route') || showChangeBusSheet) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const key = e.key.toUpperCase();
      if ((LETTER_PREFIXES as readonly string[]).includes(key)) {
        e.preventDefault();
        handlePrefixTap(key);
      } else if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        handleDigitTap(key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter') {
        if (step === 'code' && isCodeComplete) {
          e.preventDefault();
          resolveRouteForCode(codeChars);
        } else if (step === 'route') {
          e.preventDefault();
          setRouteFocus('cta');
          setStep('stops');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleToggleReverse = (routeKey: string) => {
    setReversedByKey((prev) => ({
      ...prev,
      [routeKey]: !prev[routeKey],
    }));
    if (routeKey === activeRouteKey) {
      const prevFrom = boardingStop;
      const prevTo = dropStop;
      setCustomFromStop(prevTo);
      setCustomToStop(prevFrom);
    }
  };

  const handleSelectPinnedFromSheet = (corridor: PinnedCorridorOption, busNumber: string) => {
    setSelectedMode('pinned');
    setSelectedCatalogId(null);
    setSelectedCorridorId(corridor.id);
    setSelectedBus(busNumber);
    if (!corridor.deluxeFare) {
      setServiceTier('Normal');
    } else if (serviceTier !== 'Normal' && serviceTier !== 'Deluxe') {
      setServiceTier('Normal');
    }
    setCustomFromStop('');
    setCustomToStop('');
    setShowChangeBusSheet(false);
  };

  const handleSelectCatalogFromSheet = (route: MtcCatalogRoute) => {
    setSelectedMode('catalog');
    setSelectedCatalogId(route.id);
    setSelectedBus(route.routeNo);
    setSelectedStages(route.defaultStages);
    if (!route.availableTiers.includes(serviceTier)) {
      setServiceTier(route.availableTiers[0] || 'Normal');
    }
    setCustomFromStop('');
    setCustomToStop('');
    setShowChangeBusSheet(false);
  };

  const handlePickStopFromSearch = (stopName: string) => {
    if (stopEditTarget === 'destination') {
      setCustomToStop(stopName);
    } else {
      setCustomFromStop(stopName);
    }

    const nextFrom = stopEditTarget === 'source' ? stopName : boardingStop;
    const nextTo = stopEditTarget === 'destination' ? stopName : dropStop;
    const idxA = routeStopsList.findIndex(
      (s) => s.toLowerCase() === nextFrom.toLowerCase()
    );
    const idxB = routeStopsList.findIndex(
      (s) => s.toLowerCase() === nextTo.toLowerCase()
    );
    const maxStageLimit = activeCatalogRoute?.maxStages ?? 16;

    if (idxA !== -1 && idxB !== -1 && idxA !== idxB) {
      setSelectedStages(Math.min(maxStageLimit, Math.max(1, Math.abs(idxB - idxA))));
    }
    setStep('stops');
  };

  // Price calculation directly backed by mtcRoutes.ts
  const unitFare = useMemo(() => {
    if (activeCatalogRoute) {
      return calculateStageFare(effectiveTier, selectedStages);
    }
    const isDefaultPinnedEndpoints =
      !customFromStop && !customToStop;
    if (!isDefaultPinnedEndpoints) {
      return calculateStageFare(effectiveTier, selectedStages);
    }
    if (effectiveTier === 'Deluxe' && activeCorridor.deluxeFare) {
      return activeCorridor.deluxeFare;
    }
    return activeCorridor.normalFare;
  }, [
    activeCatalogRoute,
    effectiveTier,
    selectedStages,
    customFromStop,
    customToStop,
    activeCorridor,
  ]);

  const totalFare = unitFare * passengers;

  const filteredSearchStops = useMemo(() => {
    const q = stopSearchQuery.trim().toLowerCase();
    if (!q) return routeStopsList;
    return routeStopsList.filter((s) => s.toLowerCase().includes(q));
  }, [routeStopsList, stopSearchQuery]);

  const handleBookBus = () => {
    const now = new Date();
    const expiresAt = Date.now() + 3 * 3600 * 1000;
    const ticketCodeId = `20382${Math.floor(100 + Math.random() * 899)}`;
    const fleetCode = codeChars.length === 5 ? codeChars.join('') : 'K5402';
    const dateStr = now.toLocaleDateString('en-GB');
    const timeStr = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

    const info: BookedBusTicketInfo = {
      id: `TKT-${Date.now()}`,
      ticketCodeId,
      busCode: fleetCode,
      routeNumber: selectedBus,
      tier: effectiveTier,
      passengers,
      source: boardingStop,
      destination: dropStop,
      price: totalFare,
      expiresAt,
      date: dateStr,
      time: timeStr,
    };

    const ticketItem: TicketItem = {
      id: info.id,
      ticketCodeId: info.ticketCodeId,
      busCode: info.busCode,
      routeNumber: info.routeNumber,
      tier: info.tier,
      passengers: info.passengers,
      expiresAt: info.expiresAt,
      category: `BUS ${info.routeNumber}`,
      source: info.source,
      destination: info.destination,
      price: info.price,
      date: info.date,
      time: info.time,
      status: 'Active',
    };

    if (onSuccess) {
      onSuccess(info);
    }
    setBookedTicketItem(ticketItem);
    setStep('ticket');
  };

  /* === STEP 5: FULL ACTIVATED OFFICIAL MTC DIGITAL TICKET === */
  if (step === 'ticket' && bookedTicketItem) {
    return <DigitalTicketModal ticket={bookedTicketItem} onClose={onClose} />;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="absolute inset-0 z-50 bg-black flex flex-col overflow-hidden select-none font-sans"
    >
      <canvas ref={canvasRef} className="hidden" />

      <AnimatePresence mode="wait" initial={false}>
        {/* ============================================================
            STEPS 1 & 2: BOARD CODE ENTRY + ROUTE RESOLUTION CONFIRMATION
           ============================================================ */}
        {(step === 'code' || step === 'route') && (
          <motion.div
            key="step-code-route"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -32 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 flex flex-col justify-between bg-[#090B0F] overflow-hidden"
          >
            {/* Dark Top Camera Header */}
            <div className="relative flex-1 min-h-[168px] flex flex-col items-center justify-end pb-4 px-4 overflow-hidden">
              {isScanningQr && (
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                    cameraActive ? 'opacity-80' : 'opacity-0'
                  }`}
                />
              )}

              {/* Subtle "Loading camera..." top hint matching frames 3-7 */}
              <div className="relative z-10 mb-auto pt-6 text-center">
                <span
                  className={`text-[12px] font-medium transition-colors ${
                    isScanningQr ? 'text-white/75' : 'text-white/28'
                  }`}
                >
                  Loading camera...
                </span>
              </div>

              {/* Camera scanner framing brackets */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-24 bottom-8 h-[68px]"
              >
                <span className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-white/22 rounded-tl-xl" />
                <span className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-white/22 rounded-tr-xl" />
              </div>

              {/* Quick simulated QR preset pills when Scan QR is tapped */}
              <AnimatePresence>
                {isScanningQr && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="relative z-20 mb-3 flex items-center gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => resolveRouteForCode(['K', '5', '4', '0', '2'])}
                      className="px-3 py-1 rounded-full bg-[#2563EB] text-white text-[11px] font-semibold shadow cursor-pointer"
                    >
                      Simulate QR: K5402 (MAA2)
                    </button>
                    <button
                      type="button"
                      onClick={() => resolveRouteForCode(['J', '4', '5', '0', '1'])}
                      className="px-3 py-1 rounded-full bg-white/15 text-white text-[11px] font-semibold backdrop-blur-xs cursor-pointer"
                    >
                      J4501 (45A)
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Top Nav Bar: Back Button + Scan QR Pill */}
              <div className="relative z-20 w-full flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    onClose();
                  }}
                  aria-label="Go back"
                  className="absolute left-0 w-[44px] h-[44px] rounded-full bg-white text-[#111827] flex items-center justify-center shadow-lg active:scale-95 transition-transform cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsScanningQr((prev) => !prev)}
                  className={`h-[44px] px-5 rounded-full shadow-lg flex items-center gap-2 font-bold text-[14.5px] active:scale-95 transition-all cursor-pointer ${
                    isScanningQr
                      ? 'bg-[#2563EB] text-white ring-2 ring-blue-300/60'
                      : 'bg-white text-[#0B3B8C]'
                  }`}
                >
                  <QrCode className="w-[18px] h-[18px] stroke-[2.2]" />
                  <span>{isScanningQr ? 'Scanning...' : 'Scan QR'}</span>
                </button>
              </div>
            </div>

            {/* Bottom White Rounded Sheet */}
            <div className="relative bg-white rounded-t-[30px] pt-5 pb-4 px-5 flex flex-col shrink-0 shadow-[0_-10px_40px_rgba(0,0,0,0.45)]">
              {/* Header: Blue "****" Card + Thirukkural Emblem Box */}
              <div className="flex items-center gap-3 mb-5">
                <BlueOtpStickerSvg />
                <div className="flex-1 min-w-0 border border-[#E5E7EB] rounded-[14px] px-2.5 py-1.5 flex items-center gap-2 bg-white">
                  <ThiruvalluvarAvatarSvg />
                  <p
                    className="text-[10.5px] leading-[1.4] font-medium text-[#4B5563]"
                    style={{ fontFamily: "'Noto Sans Tamil', system-ui, sans-serif" }}
                  >
                    தெய்வத்தான் ஆகா தெனினும் முயற்சிதன்
                    <br />
                    மெய்வருத்தக் கூலி தரும்
                  </p>
                </div>
              </div>

              {/* 5 Large Alphanumeric Character Boxes */}
              <div className="grid grid-cols-5 gap-2.5 px-1 mb-4">
                {[0, 1, 2, 3, 4].map((slotIdx) => {
                  const char = codeChars[slotIdx] || '';
                  return (
                    <div
                      key={slotIdx}
                      className="h-[64px] flex flex-col items-center justify-center"
                    >
                      {char ? (
                        <motion.div
                          key={`${slotIdx}-${char}`}
                          initial={{ scale: 0.9, opacity: 0.6 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ duration: 0.12 }}
                          className="w-full h-full rounded-[14px] bg-[#F5F6F8] flex items-center justify-center text-[34px] font-bold leading-none text-[#111827] tabular-nums"
                        >
                          {char}
                        </motion.div>
                      ) : (
                        <div className="w-full h-full flex items-end pb-2">
                          <span className="w-full h-[2.5px] rounded-full bg-[#9CA3AF]" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {prefixHint && (
                <p className="text-[11px] font-semibold text-[#C94A4A] text-center -mt-2 mb-2">
                  Pick a letter first: I, S, J, K, or L
                </p>
              )}

              {/* STEP 1 CTA vs STEP 2 Resolved Bus Row */}
              <div className="mb-4">
                <AnimatePresence mode="wait">
                  {step === 'code' ? (
                    <motion.div
                      key="book-btn"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.15 }}
                    >
                      <button
                        type="button"
                        disabled={!isCodeComplete}
                        onClick={() => resolveRouteForCode(codeChars)}
                        className={`w-full h-[50px] rounded-[16px] flex items-center justify-center gap-1.5 text-[15px] font-semibold text-white transition-all ${
                          isCodeComplete
                            ? 'bg-[#2563EB] hover:bg-blue-700 shadow-sm active:scale-[0.98] cursor-pointer'
                            : 'bg-[#D1D5DB] cursor-not-allowed'
                        }`}
                      >
                        <span>Book Bus ticket</span>
                        <span aria-hidden="true">&gt;&gt;</span>
                      </button>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="resolved-route-row"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E5E7EB] bg-white p-1.5 shadow-2xs">
                        {/* Left Editable Bus Number Pill */}
                        <button
                          type="button"
                          onClick={() => {
                            setRouteFocus('route');
                            setShowChangeBusSheet(true);
                          }}
                          className={`flex-1 min-w-0 h-[42px] px-2.5 rounded-xl flex items-center gap-2 text-left transition-all cursor-pointer ${
                            routeFocus === 'route'
                              ? 'ring-2 ring-[#2563EB] bg-blue-50/40'
                              : 'hover:bg-[#F5F6F8]'
                          }`}
                        >
                          <span className="w-7 h-7 rounded-full bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0">
                            <Bus className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-[15px] font-bold text-[#111827] truncate">
                            {selectedBus}
                          </span>
                          <Pencil className="w-3.5 h-3.5 text-[#4B5563] shrink-0" />
                        </button>

                        {/* Right Get Ticket -> Blue Pill */}
                        <button
                          type="button"
                          onClick={() => {
                            setRouteFocus('cta');
                            setStep('stops');
                          }}
                          className={`h-[42px] px-4 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-[14px] font-semibold flex items-center gap-1.5 shrink-0 transition-all active:scale-[0.98] cursor-pointer ${
                            routeFocus === 'cta'
                              ? 'ring-2 ring-[#2563EB] ring-offset-2'
                              : ''
                          }`}
                        >
                          <span>Get Ticket</span>
                          <span aria-hidden="true">→</span>
                        </button>
                      </div>

                      <p className="text-center text-[11.5px] text-[#6B7280]">
                        Change the bus number if it is not correct
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Custom On-Screen Alphanumeric Keypad */}
              <div className="space-y-2.5">
                {/* Row 1: Letter Prefixes I S J K L */}
                <div className="grid grid-cols-5 gap-2">
                  {LETTER_PREFIXES.map((letter) => {
                    const isSelected = codeChars[0] === letter;
                    return (
                      <button
                        key={letter}
                        type="button"
                        onClick={() => handlePrefixTap(letter)}
                        className={`h-[46px] rounded-[20px] text-[18px] font-medium flex items-center justify-center transition-all active:scale-95 cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50 text-[#2563EB] ring-1 ring-[#2563EB]/40'
                            : 'bg-[#F5F6F8] text-[#6B7280] hover:bg-gray-200/80'
                        }`}
                      >
                        {letter}
                      </button>
                    );
                  })}
                </div>

                {/* Rows 2–5: Digits + Clear / 0 / Backspace */}
                <div className="grid grid-cols-3 gap-y-1 text-center">
                  {DIGIT_ROWS.flat().map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handleDigitTap(digit)}
                      className={`h-[48px] rounded-xl text-[22px] font-medium tabular-nums transition-colors active:scale-95 cursor-pointer ${
                        hasPrefix
                          ? 'text-[#111827] hover:bg-[#F5F6F8]'
                          : 'text-[#9CA3AF] hover:bg-[#F5F6F8]'
                      }`}
                    >
                      {digit}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={handleClear}
                    className="h-[48px] rounded-xl font-mono text-[14px] font-medium text-[#374151] hover:bg-[#F5F6F8] active:scale-95 transition-colors cursor-pointer"
                  >
                    Clear
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDigitTap('0')}
                    className={`h-[48px] rounded-xl text-[22px] font-medium tabular-nums transition-colors active:scale-95 cursor-pointer ${
                      hasPrefix
                        ? 'text-[#111827] hover:bg-[#F5F6F8]'
                        : 'text-[#9CA3AF] hover:bg-[#F5F6F8]'
                    }`}
                  >
                    0
                  </button>

                  <button
                    type="button"
                    onClick={handleBackspace}
                    aria-label="Backspace"
                    className="h-[48px] rounded-xl text-[#374151] hover:bg-[#F5F6F8] flex items-center justify-center active:scale-95 transition-colors cursor-pointer"
                  >
                    <Delete className="w-5 h-5 stroke-[1.9]" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ============================================================
            STEP 3: STOP SELECTION SHEET (Frames 8–9)
           ============================================================ */}
        {step === 'stops' && (
          <motion.div
            key="step-stops"
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 flex flex-col justify-between bg-white overflow-hidden"
          >
            <div>
              {/* Top Bar: X Close | Route + Blue Pencil + Tier | Red 3D Bus */}
              <div className="relative flex items-start justify-between px-4 pt-5 pb-3">
                <button
                  type="button"
                  onClick={() => setStep('route')}
                  aria-label="Back to route confirmation"
                  className="w-10 h-10 rounded-full bg-[#F5F6F8] hover:bg-gray-200 text-[#111827] flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                >
                  <X className="w-5 h-5 stroke-[2.1]" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowChangeBusSheet(true)}
                  className="flex flex-col items-center text-center pt-0.5 cursor-pointer"
                  title="Tap to change bus route or service tier"
                >
                  <span className="flex items-center gap-1.5 text-[18px] font-bold text-[#111827] tracking-tight">
                    <span>{selectedBus}</span>
                    <Pencil className="w-4 h-4 text-[#2563EB] fill-[#2563EB]/15" />
                  </span>
                  <span className="mt-0.5 text-[11px] font-medium tracking-wider text-[#6B7280] uppercase">
                    {formatTierLabel(effectiveTier)}
                  </span>
                </button>

                <div className="-mr-4 -mt-1 pointer-events-none">
                  <RedBus3DIcon className="w-16 h-16" />
                </div>
              </div>

              {/* Source & Destination Stop Cards */}
              <div className="px-4 mt-2">
                <button
                  type="button"
                  onClick={() => {
                    setStopEditTarget('source');
                    setStopSearchQuery('');
                    setStep('search');
                  }}
                  className="relative w-full rounded-2xl border border-[#E5E7EB] bg-white px-10 py-3.5 text-center shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:border-blue-300 transition-colors cursor-pointer"
                >
                  <span className="block text-[12px] font-medium text-[#6B7280]">
                    Source Stop
                  </span>
                  <span className="block mt-1 text-[15px] font-semibold text-[#111827] truncate">
                    {boardingStop}
                  </span>
                  <Pencil className="w-4 h-4 text-[#6B7280] absolute right-4 top-1/2 -translate-y-1/2" />
                </button>

                {/* Center Swap Chevron */}
                <div className="flex justify-center py-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleReverse(activeRouteKey)}
                    aria-label="Swap source and destination stops"
                    title="Swap stops"
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[#9CA3AF] hover:bg-[#F5F6F8] hover:text-[#111827] transition-colors cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setStopEditTarget('destination');
                    setStopSearchQuery('');
                    setStep('search');
                  }}
                  className="relative w-full rounded-2xl border border-[#E5E7EB] bg-white px-10 py-3.5 text-center shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:border-blue-300 transition-colors cursor-pointer"
                >
                  <span className="block text-[12px] font-medium text-[#6B7280]">
                    Destination Stop
                  </span>
                  <span className="block mt-1 text-[15px] font-semibold text-[#111827] truncate">
                    {dropStop}
                  </span>
                  <Pencil className="w-4 h-4 text-[#6B7280] absolute right-4 top-1/2 -translate-y-1/2" />
                </button>
              </div>
            </div>

            {/* Bottom Fixed Payment & Crimson Book Bus CTA */}
            <div className="border-t border-[#F3F4F6] bg-white px-4 pt-3.5 pb-6">
              <div className="flex items-center justify-between gap-3 mb-3.5">
                <span className="text-[13.5px] font-medium text-[#6B7280]">
                  Ticket payment information
                </span>

                <div className="inline-flex items-center gap-1 rounded-full bg-[#F5F6F8] px-2.5 py-1.5">
                  {passengers > 1 && (
                    <button
                      type="button"
                      onClick={() => setPassengers((p) => Math.max(1, p - 1))}
                      aria-label="Decrease passengers"
                      className="w-6 h-6 rounded-full flex items-center justify-center text-[#374151] hover:bg-gray-200 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <span className="px-1 text-[14px] font-bold text-[#111827] tabular-nums">
                    {passengers.toString().padStart(2, '0')}
                  </span>
                  <User className="w-3.5 h-3.5 text-[#111827] fill-[#111827]" />

                  <button
                    type="button"
                    onClick={() => setPassengers((p) => Math.min(9, p + 1))}
                    aria-label="Increase passengers"
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[#111827] hover:bg-gray-200 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleBookBus}
                className="w-full h-[52px] rounded-2xl bg-[#C94A4A] hover:bg-[#b83e3e] text-white text-[15.5px] font-semibold shadow-sm active:scale-[0.99] transition-all tabular-nums cursor-pointer"
              >
                Book Bus @ ₹{totalFare}
              </button>
            </div>
          </motion.div>
        )}

        {/* ============================================================
            STEP 4: STOP SEARCH & LIST VIEW (Frame 10)
           ============================================================ */}
        {step === 'search' && (
          <motion.div
            key="step-search"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 flex flex-col bg-white overflow-hidden"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between px-4 pt-5 pb-3 shrink-0">
              <button
                type="button"
                onClick={() => setStep('stops')}
                aria-label="Back to stop selection"
                className="w-10 h-10 rounded-full bg-[#F5F6F8] hover:bg-gray-200 text-[#111827] flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
              >
                <X className="w-5 h-5 stroke-[2.1]" />
              </button>

              <button
                type="button"
                onClick={() => setShowChangeBusSheet(true)}
                className="flex flex-col items-center text-center cursor-pointer"
              >
                <span className="flex items-center gap-1.5 text-[18px] font-bold text-[#111827] tracking-tight">
                  <span>{selectedBus}</span>
                  <Pencil className="w-4 h-4 text-[#2563EB] fill-[#2563EB]/15" />
                </span>
                <span className="mt-0.5 text-[11px] font-medium tracking-wider text-[#6B7280] uppercase">
                  {formatTierLabel(effectiveTier)}
                </span>
              </button>

              <div className="w-10" aria-hidden="true" />
            </div>

            {/* Opposite Stop + Search Box */}
            <div className="px-4 shrink-0">
              <div className="relative rounded-2xl border border-[#E5E7EB] bg-white px-10 py-3.5 text-center shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
                <span className="block text-[12px] font-medium text-[#6B7280]">
                  {stopEditTarget === 'destination' ? 'Source Stop' : 'Destination Stop'}
                </span>
                <span className="block mt-1 text-[15px] font-semibold text-[#111827] truncate">
                  {stopEditTarget === 'destination' ? boardingStop : dropStop}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStopEditTarget((prev) =>
                      prev === 'destination' ? 'source' : 'destination'
                    );
                    setStopSearchQuery('');
                  }}
                  aria-label="Edit opposite stop"
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>

              <div className="flex justify-center py-1.5 text-[#9CA3AF]">
                <ChevronDown className="w-4 h-4" />
              </div>

              <div className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 shadow-[0_2px_10px_rgba(0,0,0,0.03)] focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/20">
                <label
                  htmlFor="bus-stop-search-input"
                  className="block text-center text-[12px] font-medium text-[#6B7280]"
                >
                  {stopEditTarget === 'destination'
                    ? 'Destination station'
                    : 'Source station'}
                </label>
                <div className="mt-1.5 flex items-center justify-center gap-2">
                  <Search className="w-4 h-4 text-[#6B7280] shrink-0" />
                  <input
                    id="bus-stop-search-input"
                    type="text"
                    value={stopSearchQuery}
                    onChange={(e) => setStopSearchQuery(e.target.value)}
                    placeholder={
                      stopEditTarget === 'destination'
                        ? 'Search or Enter Destination Stop'
                        : 'Search or Enter Source Stop'
                    }
                    autoFocus
                    className="w-full bg-transparent text-[14px] font-medium text-[#111827] placeholder:text-[#6B7280] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Grey Rounded Stop List Dropdown Container */}
            <div className="mx-4 mt-3 mb-5 flex-1 flex flex-col overflow-hidden rounded-3xl bg-[#ECEEF2] px-3.5 pt-3.5 pb-3">
              <div className="text-center mb-2.5 shrink-0">
                <p className="text-[12px] font-medium text-[#6B7280]">
                  {stopEditTarget === 'destination'
                    ? 'Select Destination Stop'
                    : 'Select Source Stop'}
                </p>
                <p className="mt-0.5 text-[12px] font-medium text-[#4B5563]">
                  {selectedBus} ↓ towards {routeTerminus}
                </p>
              </div>

              <div className="flex-1 overflow-y-auto no-scrollbar space-y-2.5 pb-1">
                {filteredSearchStops.map((stop) => (
                  <button
                    key={stop}
                    type="button"
                    onClick={() => handlePickStopFromSearch(stop)}
                    className="w-full min-h-[48px] rounded-2xl bg-white hover:bg-blue-50/70 px-4 py-3 text-center text-[14px] font-medium text-[#111827] shadow-2xs active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <span className="block truncate">{stop}</span>
                  </button>
                ))}

                {stopSearchQuery.trim().length > 0 &&
                  !filteredSearchStops.some(
                    (s) => s.toLowerCase() === stopSearchQuery.trim().toLowerCase()
                  ) && (
                    <button
                      type="button"
                      onClick={() => handlePickStopFromSearch(stopSearchQuery.trim())}
                      className="w-full min-h-[48px] rounded-2xl border border-[#2563EB]/30 bg-blue-50 px-4 py-3 text-center text-[14px] font-semibold text-[#2563EB] cursor-pointer"
                    >
                      Use &ldquo;{stopSearchQuery.trim()}&rdquo;
                    </button>
                  )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Searchable Change Bus Bottom Sheet + Fare Chart (uses existing mtcRoutes.ts) */}
      <AnimatePresence>
        {showChangeBusSheet && (
          <ChangeBusSheet
            selectedMode={selectedMode}
            selectedPinnedId={selectedCorridorId}
            selectedCatalogId={selectedCatalogId}
            selectedBus={selectedBus}
            serviceTier={serviceTier}
            reversedByKey={reversedByKey}
            onChangeTier={(tier) => setServiceTier(tier)}
            onToggleReverse={handleToggleReverse}
            onSelectPinned={handleSelectPinnedFromSheet}
            onSelectCatalog={handleSelectCatalogFromSheet}
            onClose={() => setShowChangeBusSheet(false)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default QrScannerOverlay;
