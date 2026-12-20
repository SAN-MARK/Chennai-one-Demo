import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import jsQR from 'jsqr';
import {
  ArrowLeft,
  ChevronsRight,
  Delete,
  X,
  ChevronRight,
  Bus,
  Camera,
  ArrowUpDown,
} from 'lucide-react';
import { GreenBus3DIcon } from './TransitIllustrations';
import DigitalTicketModal from './DigitalTicketModal';
import { TicketItem } from './TicketSimulator';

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

const LETTER_PREFIXES = ['I', 'S', 'J', 'K', 'L'] as const;

type CorridorId =
  | 'sithalapakkam-medavakkam'
  | 'medavakkam-west-tambaram'
  | 'medavakkam-east-tambaram'
  | 'west-tambaram-mannivakkam';

type ServiceTier = 'Normal' | 'Deluxe';

interface CorridorOption {
  id: CorridorId;
  from: string;
  to: string;
  defaultReversed: boolean;
  busNumbers: string[];
  normalFare: number;
  deluxeFare?: number;
  etas: string[];
  timetable: string[];
}

const CORRIDORS: CorridorOption[] = [
  {
    id: 'sithalapakkam-medavakkam',
    from: 'Sithalapakkam',
    to: 'Medavakkam',
    defaultReversed: true,
    busNumbers: ['51B'],
    normalFare: 7,
    etas: ['6min', '18min', '34min', '52min'],
    timetable: ['06:10 AM', '06:35 AM', '07:00 AM', '07:30 AM', '08:05 AM', '08:40 AM'],
  },
  {
    id: 'medavakkam-west-tambaram',
    from: 'Medavakkam',
    to: 'West Tambaram',
    defaultReversed: false,
    busNumbers: ['99A', '99', '99x', '51x', 'A51x'],
    normalFare: 10,
    deluxeFare: 21,
    etas: ['8min', '22min', '37min', '1hr 04min'],
    timetable: ['06:00 AM', '06:25 AM', '06:50 AM', '07:20 AM', '07:55 AM', '08:30 AM'],
  },
  {
    id: 'medavakkam-east-tambaram',
    from: 'Medavakkam',
    to: 'East Tambaram',
    defaultReversed: false,
    busNumbers: ['95', '95x', '51A'],
    normalFare: 9,
    deluxeFare: 19,
    etas: ['10min', '26min', '41min', '1hr 10min'],
    timetable: ['06:15 AM', '06:40 AM', '07:05 AM', '07:35 AM', '08:10 AM', '08:45 AM'],
  },
  {
    id: 'west-tambaram-mannivakkam',
    from: 'West Tambaram',
    to: 'Mannivakkam',
    defaultReversed: false,
    busNumbers: ['55x', '55v', '583', '579A', '579C'],
    normalFare: 8,
    deluxeFare: 17,
    etas: ['9min', '24min', '39min', '1hr 08min'],
    timetable: ['06:05 AM', '06:30 AM', '06:55 AM', '07:25 AM', '08:00 AM', '08:35 AM'],
  },
];

const INITIAL_REVERSED_MAP: Record<CorridorId, boolean> = {
  'sithalapakkam-medavakkam': true,
  'medavakkam-west-tambaram': false,
  'medavakkam-east-tambaram': false,
  'west-tambaram-mannivakkam': false,
};

const PREFIX_DEFAULTS: Record<string, { corridorId: CorridorId; busNumber: string }> = {
  I: { corridorId: 'sithalapakkam-medavakkam', busNumber: '51B' },
  S: { corridorId: 'medavakkam-west-tambaram', busNumber: '99' },
  J: { corridorId: 'medavakkam-east-tambaram', busNumber: '95' },
  K: { corridorId: 'west-tambaram-mannivakkam', busNumber: '579A' },
  L: { corridorId: 'west-tambaram-mannivakkam', busNumber: '55x' },
};

const getCorridorById = (id: CorridorId): CorridorOption =>
  CORRIDORS.find((c) => c.id === id) || CORRIDORS[1];

/** Small blue MTC OTP sticker badge matching the 5-digit entry screenshot */
const BlueOtpStickerSvg = () => (
  <svg viewBox="0 0 92 52" className="w-[74px] h-[42px] shrink-0" aria-hidden="true">
    <defs>
      <linearGradient id="otpCardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0f5fe0" />
        <stop offset="65%" stopColor="#1b4fd6" />
        <stop offset="100%" stopColor="#2876f5" />
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="92" height="52" rx="10" fill="url(#otpCardGrad)" />
    <path d="M62 4 C82 10 88 26 78 46 L92 52 L92 0 Z" fill="#3b82f6" opacity="0.45" />
    <circle cx="80" cy="26" r="19" fill="none" stroke="#60a5fa" strokeWidth="6" opacity="0.55" />
    <rect x="10" y="10" width="44" height="3.5" rx="2" fill="#93c5fd" opacity="0.45" />
    <g fill="#ffffff" fontSize="18" fontWeight="900" fontFamily="system-ui, sans-serif">
      <text x="10" y="34">*</text>
      <text x="24" y="34">*</text>
      <text x="38" y="34">*</text>
      <text x="52" y="34">*</text>
    </g>
    <rect x="10" y="40" width="22" height="3" rx="1.5" fill="#93c5fd" opacity="0.35" />
    <rect x="38" y="40" width="16" height="3" rx="1.5" fill="#93c5fd" opacity="0.35" />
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

export const QrScannerOverlay: React.FC<QrScannerOverlayProps> = ({
  initialMode = 'otp',
  onClose,
  onSuccess,
}) => {
  const [isScanningQr, setIsScanningQr] = useState(initialMode === 'scan');
  const [cameraActive, setCameraActive] = useState(false);
  const [step, setStep] = useState<'code' | 'confirm' | 'ticket'>('code');
  const [codeChars, setCodeChars] = useState<string[]>([]);
  const [prefixHint, setPrefixHint] = useState(false);

  // Ticket Confirmation state scoped to the 4 South Chennai corridors
  const [selectedPrefix, setSelectedPrefix] = useState<string>('S');
  const [selectedCorridorId, setSelectedCorridorId] = useState<CorridorId>(
    'medavakkam-west-tambaram'
  );
  const [selectedBus, setSelectedBus] = useState<string>('99');
  const [serviceTier, setServiceTier] = useState<ServiceTier>('Normal');
  const [reversedByCorridor, setReversedByCorridor] = useState<Record<CorridorId, boolean>>(
    INITIAL_REVERSED_MAP
  );
  const [passengers, setPassengers] = useState<number>(1);
  const [showChangeBusSheet, setShowChangeBusSheet] = useState<boolean>(false);
  const [showTimetable, setShowTimetable] = useState<boolean>(false);
  const [bookedTicketItem, setBookedTicketItem] = useState<TicketItem | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const hasPrefix = codeChars.length >= 1 && LETTER_PREFIXES.includes(codeChars[0] as any);
  const isCodeComplete = codeChars.length === 5;
  const activeCorridor = getCorridorById(selectedCorridorId);
  const supportsDeluxe = typeof activeCorridor.deluxeFare === 'number';
  const effectiveTier: ServiceTier = supportsDeluxe ? serviceTier : 'Normal';
  const isReversed = reversedByCorridor[activeCorridor.id];
  const boardingStop = isReversed ? activeCorridor.to : activeCorridor.from;
  const dropStop = isReversed ? activeCorridor.from : activeCorridor.to;
  const otherBusCount = Math.max(0, activeCorridor.busNumbers.length - 1);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const openConfirmationForCode = useCallback(
    (chars: string[]) => {
      const p = chars[0] && PREFIX_DEFAULTS[chars[0]] ? chars[0] : 'S';
      const mapping = PREFIX_DEFAULTS[p];
      const corridor = getCorridorById(mapping.corridorId);
      setCodeChars(chars);
      setSelectedPrefix(p);
      setSelectedCorridorId(mapping.corridorId);
      setSelectedBus(mapping.busNumber);
      setServiceTier((prev) => (corridor.deluxeFare ? prev : 'Normal'));
      setPassengers(1);
      setShowChangeBusSheet(false);
      setShowTimetable(false);
      setIsScanningQr(false);
      stopCamera();
      setStep('confirm');
    },
    [stopCamera]
  );

  // Live camera preview + jsQR scanning
  useEffect(() => {
    if (!isScanningQr || step !== 'code') {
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
                  : ['J', '2', '1', '1', '1'];
                openConfirmationForCode(parsed);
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
  }, [isScanningQr, step, stopCamera, openConfirmationForCode]);

  const handlePrefixTap = (letter: string) => {
    setPrefixHint(false);
    setCodeChars((prev) => (prev.length === 0 ? [letter] : [letter, ...prev.slice(1, 5)]));
  };

  const handleDigitTap = (digit: string) => {
    if (!hasPrefix) {
      setPrefixHint(true);
      setTimeout(() => setPrefixHint(false), 1200);
      return;
    }
    setCodeChars((prev) => (prev.length >= 5 ? prev : [...prev, digit]));
  };

  const handleToggleReverse = (corridorId: CorridorId) => {
    setReversedByCorridor((prev) => ({
      ...prev,
      [corridorId]: !prev[corridorId],
    }));
  };

  const handleSelectBusFromSheet = (corridor: CorridorOption, busNumber: string) => {
    setSelectedCorridorId(corridor.id);
    setSelectedBus(busNumber);
    if (!corridor.deluxeFare) {
      setServiceTier('Normal');
    }
    setShowTimetable(false);
    setShowChangeBusSheet(false);
  };

  const unitFare =
    effectiveTier === 'Deluxe' && activeCorridor.deluxeFare
      ? activeCorridor.deluxeFare
      : activeCorridor.normalFare;

  const totalFare = unitFare * passengers;

  const handleBookBus = () => {
    const now = new Date();
    const expiresAt = Date.now() + 3 * 3600 * 1000;
    const ticketCodeId = `20382${Math.floor(100 + Math.random() * 899)}`;
    const fleetCode = codeChars.length === 5 ? codeChars.join('') : `${selectedPrefix}2111`;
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

  /* === STEP 3: FULL ACTIVATED OFFICIAL MTC DIGITAL TICKET (image_f1368514.png) === */
  if (step === 'ticket' && bookedTicketItem) {
    return <DigitalTicketModal ticket={bookedTicketItem} onClose={onClose} />;
  }

  /* === STEP 2: TICKET CONFIRMATION (with Change Bus bottom sheet) === */
  if (step === 'confirm') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 z-50 flex flex-col justify-between bg-[#e6f3fb] font-sans select-none overflow-hidden"
      >
        {/* Subtle faded map top strip */}
        <div className="relative h-[68px] shrink-0 overflow-hidden bg-gradient-to-r from-[#d8f1dc] via-[#e9f5e8] to-[#87d6f5] px-4 flex items-center justify-center">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation"
            className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white shadow-md flex items-center justify-center text-slate-900 cursor-pointer active:scale-95 transition-transform"
          >
            <X className="w-5 h-5 stroke-[2.3]" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="bg-white/95 backdrop-blur-sm px-4 py-1.5 rounded-full shadow-sm flex items-center gap-2 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5 text-slate-400" />
            <span>Swipe down to view map</span>
            <X className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>

        {/* Main Light Rounded Sheet */}
        <div className="flex-1 bg-[#f4f5f7] rounded-t-[28px] flex flex-col overflow-hidden shadow-[0_-8px_30px_rgba(15,23,42,0.08)]">
          {/* Grab handle */}
          <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mt-2.5 mb-2 shrink-0" />

          {/* Header */}
          <h2 className="text-[17px] font-medium text-[#70757a] text-center mb-4 shrink-0">
            Ticket Confirmation
          </h2>

          {/* Scrollable Cards */}
          <div className="flex-1 overflow-y-auto no-scrollbar px-4 space-y-4 pb-4">
            {/* Card 1: Location, Reverse Direction & Live Price */}
            <div className="bg-white rounded-[20px] p-4 shadow-[0_1px_8px_rgba(15,23,42,0.04)] border border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowChangeBusSheet(true)}
                  className="text-left min-w-0 flex-1 space-y-1.5 cursor-pointer"
                  title="Tap to change bus route"
                >
                  <p className="text-[15.5px] font-semibold text-slate-900 truncate">
                    {boardingStop}
                  </p>
                  <p className="text-[15.5px] font-medium text-slate-800 flex items-center gap-1.5 truncate">
                    <span className="text-slate-500 text-sm shrink-0">↘</span>
                    <span className="truncate">{dropStop}</span>
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleReverse(activeCorridor.id)}
                  aria-label="Reverse route direction"
                  title="Reverse direction"
                  className="w-11 h-11 rounded-full bg-[#f4f5f7] hover:bg-slate-200/80 text-slate-700 flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
                >
                  <ArrowUpDown className="w-4 h-4 stroke-[2.2]" />
                </button>

                <div className="shrink-0 pl-1 flex items-baseline gap-0.5 text-slate-900 tabular-nums">
                  <span className="text-[14px] font-medium">₹</span>
                  <span className="text-[26px] font-semibold leading-none tracking-tight">
                    {totalFare}
                  </span>
                </div>
              </div>
            </div>

            {/* Card 2: Route Details, Normal/Deluxe Toggle, Change Bus, 3D Green Bus, ETAs & Time Table */}
            <div className="relative bg-white rounded-[24px] p-4 shadow-[0_1px_8px_rgba(15,23,42,0.04)] border border-slate-100 overflow-hidden">
              {/* Top Route Header */}
              <div className="flex items-center justify-between gap-3 mb-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <Bus className="w-5 h-5 text-slate-800 stroke-[2.2] shrink-0" />
                  <span className="text-[22px] font-bold text-slate-900 leading-none tracking-tight whitespace-nowrap">
                    {selectedBus}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="text-[13px] font-medium text-[#70757a] tabular-nums whitespace-nowrap">
                    {effectiveTier} · ₹{unitFare}
                  </span>
                </div>
              </div>

              {/* Left content + peeking 3D Green Bus */}
              <div className="relative pr-24">
                <p className="text-[13px] font-medium text-[#70757a] leading-snug mb-3">
                  {otherBusCount > 0
                    ? `Works on ${otherBusCount} more ${otherBusCount === 1 ? 'bus' : 'buses'} on this route.`
                    : `Fixed ₹${activeCorridor.normalFare} fare on this route.`}
                </p>

                {/* Normal / Deluxe Segmented Toggle (hidden on 51B which is Normal-only) */}
                {supportsDeluxe && (
                  <div
                    role="group"
                    aria-label="Service tier"
                    className="inline-flex items-center gap-1 p-1 bg-[#f4f5f7] rounded-[12px] mb-3"
                  >
                    {(['Normal', 'Deluxe'] as ServiceTier[]).map((tier) => {
                      const active = effectiveTier === tier;
                      const fare =
                        tier === 'Deluxe' ? activeCorridor.deluxeFare : activeCorridor.normalFare;
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => setServiceTier(tier)}
                          className={`min-h-[36px] px-3 rounded-[9px] text-[12.5px] font-semibold whitespace-nowrap shrink-0 tabular-nums transition-all cursor-pointer ${
                            active
                              ? 'bg-slate-900 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {tier} ₹{fare}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div>
                  <button
                    type="button"
                    onClick={() => setShowChangeBusSheet(true)}
                    className="min-h-[44px] bg-[#f4f5f7] hover:bg-slate-200/80 text-slate-900 font-semibold text-[13.5px] px-4 py-2.5 rounded-[14px] inline-flex items-center gap-3 whitespace-nowrap shrink-0 active:scale-95 transition-all cursor-pointer mb-4"
                  >
                    <span>Change Bus</span>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>
                </div>

                <p className="text-[13px] font-medium text-slate-700 leading-snug">
                  Arrives at {boardingStop}
                </p>
              </div>

              {/* Right peeking 3D green bus illustration */}
              <div className="pointer-events-none absolute -right-7 top-11">
                <GreenBus3DIcon className="w-[144px] h-[108px]" />
              </div>

              {/* 4 Arrival ETA times */}
              <div className="flex items-center gap-2 flex-wrap mt-3 text-[12px] font-bold tabular-nums">
                {activeCorridor.etas.map((eta, idx) => (
                  <span
                    key={eta}
                    className={`px-2.5 py-1 rounded-[8px] ${
                      idx === 0
                        ? 'bg-[#e8f8ef] text-[#0f7b45]'
                        : 'bg-[#fff5e6] text-[#c26a0d]'
                    }`}
                  >
                    {eta}
                  </span>
                ))}
              </div>

              {/* Time Table Link */}
              <button
                type="button"
                onClick={() => setShowTimetable((prev) => !prev)}
                className="mt-4 min-h-[36px] inline-flex items-center text-[13.5px] font-semibold text-[#0066cc] underline underline-offset-2 cursor-pointer"
              >
                Time Table
              </button>

              {showTimetable && (
                <div className="mt-2 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2">
                  {activeCorridor.timetable.map((t) => (
                    <span
                      key={t}
                      className="text-center text-[11px] font-mono tabular-nums font-bold text-slate-600 bg-slate-50 py-1.5 rounded-lg"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bottom White Payment Dock */}
          <div className="bg-white px-4 pt-3.5 pb-6 shadow-[0_-6px_20px_rgba(15,23,42,0.06)] space-y-3.5 shrink-0">
            <div className="flex items-center justify-between">
              <div className="text-[13.5px] font-medium text-[#70757a] leading-tight">
                Ticket payment
                <br />
                information
              </div>

              <button
                type="button"
                onClick={() => setPassengers((p) => (p >= 5 ? 1 : p + 1))}
                className="min-h-[44px] bg-[#f4f5f7] hover:bg-slate-200/80 text-slate-900 font-semibold text-[13.5px] px-4 py-2 rounded-full inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 tabular-nums cursor-pointer active:scale-95 transition-transform"
                title="Tap to change ticket count"
              >
                <span>
                  {passengers.toString().padStart(2, '0')} Ticket{passengers > 1 ? 's' : ''}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleBookBus}
              className="w-full h-[52px] rounded-[16px] text-white font-bold text-[15.5px] tabular-nums shadow-md bg-[#ea4b51] hover:bg-[#dc3c42] active:scale-[0.985] cursor-pointer transition-all"
            >
              Book Bus @ ₹{totalFare}
            </button>
          </div>
        </div>

        {/* === CHANGE BUS BOTTOM SHEET (Grouped by the 4 Corridors) === */}
        <AnimatePresence>
          {showChangeBusSheet && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setShowChangeBusSheet(false)}
              className="absolute inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex flex-col justify-end"
            >
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-t-[28px] max-h-[82%] flex flex-col shadow-2xl overflow-hidden"
              >
                {/* Grab handle */}
                <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mt-2.5 mb-1 shrink-0" />

                {/* Sheet Header */}
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100 shrink-0">
                  <h3 className="text-[16px] font-bold text-slate-900">Select Bus Route</h3>
                  <button
                    type="button"
                    onClick={() => setShowChangeBusSheet(false)}
                    aria-label="Close route picker"
                    className="w-11 h-11 rounded-full bg-[#f4f5f7] hover:bg-slate-200/80 text-slate-700 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                  >
                    <X className="w-5 h-5 stroke-[2.2]" />
                  </button>
                </div>

                {/* Global Normal / Deluxe Preview Toggle */}
                <div className="px-4 pt-3 pb-2 shrink-0 flex items-center justify-between gap-3">
                  <span className="text-[12.5px] font-medium text-[#70757a]">Fare tier</span>
                  <div
                    role="group"
                    aria-label="Preview fare tier"
                    className="inline-flex items-center gap-1 p-1 bg-[#f4f5f7] rounded-[12px]"
                  >
                    {(['Normal', 'Deluxe'] as ServiceTier[]).map((tier) => {
                      const active = serviceTier === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => setServiceTier(tier)}
                          className={`min-h-[38px] px-4 rounded-[9px] text-[13px] font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                            active
                              ? 'bg-slate-900 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {tier}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Corridor Groups */}
                <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-6 divide-y divide-slate-100">
                  {CORRIDORS.map((corridor) => {
                    const corridorReversed = reversedByCorridor[corridor.id];
                    const origin = corridorReversed ? corridor.to : corridor.from;
                    const dest = corridorReversed ? corridor.from : corridor.to;
                    const hasDeluxe = typeof corridor.deluxeFare === 'number';
                    const previewFare =
                      serviceTier === 'Deluxe' && hasDeluxe
                        ? corridor.deluxeFare!
                        : corridor.normalFare;

                    return (
                      <div key={corridor.id} className="py-4 space-y-2.5">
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
                              onClick={() => handleToggleReverse(corridor.id)}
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
                              selectedCorridorId === corridor.id && selectedBus === busNo;
                            return (
                              <button
                                key={busNo}
                                type="button"
                                onClick={() => handleSelectBusFromSheet(corridor, busNo)}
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
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  }

  /* === STEP 1: EXACT 5-DIGIT BUS CODE & SCAN QR SCREEN (image_5a7be9c8.png) === */
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.2 }}
      className="absolute inset-0 z-50 bg-black flex flex-col justify-between overflow-hidden select-none font-sans"
    >
      <canvas ref={canvasRef} className="hidden" />

      {/* TOP PURE BLACK VIEWFINDER AREA */}
      <div className="relative flex-1 min-h-[34%] bg-black flex flex-col items-center justify-center overflow-hidden">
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

        {!isScanningQr ? (
          <div className="relative w-[220px] h-[110px] -mt-4 flex items-start justify-between pointer-events-none">
            <span className="w-[34px] h-[34px] border-t-[3px] border-l-[3px] border-white rounded-tl-[16px]" />
            <span className="w-[34px] h-[34px] border-t-[3px] border-r-[3px] border-white rounded-tr-[16px]" />
          </div>
        ) : (
          <div className="relative z-10 flex flex-col items-center gap-3 -mt-6">
            <div className="relative w-[178px] h-[178px] rounded-[24px] bg-white/5 flex items-center justify-center overflow-hidden">
              <span className="absolute top-0 left-0 w-8 h-8 border-t-[3.5px] border-l-[3.5px] border-[#38bdf8] rounded-tl-[20px]" />
              <span className="absolute top-0 right-0 w-8 h-8 border-t-[3.5px] border-r-[3.5px] border-[#3b82f6] rounded-tr-[20px]" />
              <span className="absolute bottom-0 left-0 w-8 h-8 border-b-[3.5px] border-l-[3.5px] border-[#6366f1] rounded-bl-[20px]" />
              <span className="absolute bottom-0 right-0 w-8 h-8 border-b-[3.5px] border-r-[3.5px] border-[#7c3aed] rounded-br-[20px]" />
              <motion.div
                animate={{ y: [-68, 68, -68] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                className="w-[146px] h-[2.5px] rounded-full bg-gradient-to-r from-[#38bdf8] via-white to-[#7c3aed] shadow-[0_0_14px_rgba(56,189,248,0.9)]"
              />
              <Camera className="w-8 h-8 text-white/30" />
            </div>
            <button
              type="button"
              onClick={() => openConfirmationForCode(['J', '2', '1', '1', '1'])}
              className="text-[11px] font-semibold text-sky-300 underline cursor-pointer"
            >
              Tap to simulate QR scan (J2111)
            </button>
          </div>
        )}

        <div className="absolute bottom-4 inset-x-4 flex items-center justify-center z-20">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Go back"
            className="absolute left-0 w-[44px] h-[44px] rounded-full bg-white text-[#1f2937] flex items-center justify-center shadow-lg active:scale-95 transition-transform cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
          </button>

          <button
            type="button"
            onClick={() => setIsScanningQr((prev) => !prev)}
            className={`h-[44px] px-5 rounded-full shadow-lg flex items-center gap-2 font-sans font-bold text-[15px] active:scale-95 transition-all cursor-pointer ${
              isScanningQr ? 'bg-[#0066cc] text-white' : 'bg-white text-[#0066cc]'
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 stroke-current fill-none stroke-[2.2]" aria-hidden="true">
              <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" strokeLinecap="round" />
              <rect x="7.5" y="7.5" width="3.5" height="3.5" rx="0.5" fill="currentColor" stroke="none" />
              <rect x="13" y="7.5" width="3.5" height="3.5" rx="0.5" fill="currentColor" stroke="none" />
              <rect x="7.5" y="13" width="3.5" height="3.5" rx="0.5" fill="currentColor" stroke="none" />
              <rect x="13.5" y="13.5" width="3" height="3" rx="0.5" fill="currentColor" stroke="none" />
            </svg>
            <span>{isScanningQr ? 'Scanning...' : 'Scan QR'}</span>
          </button>
        </div>
      </div>

      {/* BOTTOM WHITE ROUNDED SHEET */}
      <div className="relative bg-white rounded-t-[32px] pt-5 pb-3 flex flex-col shrink-0 shadow-[0_-10px_40px_rgba(0,0,0,0.45)]">
        {/* Top Sticker + Thirukkural Quote Card */}
        <div className="px-6 flex items-center gap-3 mb-7">
          <BlueOtpStickerSvg />
          <div className="flex-1 min-w-0 border border-[#9ca3af]/60 rounded-[14px] px-2.5 py-1.5 flex items-center gap-2 bg-white">
            <ThiruvalluvarAvatarSvg />
            <p
              className="text-[10.5px] leading-[1.45] font-semibold text-[#5f6368] tracking-tight"
              style={{ fontFamily: "'Noto Sans Tamil', system-ui, sans-serif" }}
            >
              தெய்வத்தான் ஆகா தெனினும் முயற்சிதன்
              <br />
              மெய்வருத்தக் கூலி தரும்
            </p>
          </div>
        </div>

        {/* 5-Digit Bus Number Code Slots */}
        <div className="px-8 mb-6">
          <div className="grid grid-cols-5 gap-3 items-end">
            {[0, 1, 2, 3, 4].map((slotIdx) => {
              const char = codeChars[slotIdx] || '';
              const isNext = slotIdx === codeChars.length;
              return (
                <div key={slotIdx} className="flex flex-col items-center">
                  <span
                    className={`h-9 flex items-end justify-center pb-1 text-[26px] font-bold font-mono leading-none ${
                      char ? 'text-[#111827]' : 'text-transparent'
                    }`}
                  >
                    {char || '0'}
                  </span>
                  <span
                    className={`w-full h-[3.5px] rounded-full transition-colors ${
                      char ? 'bg-[#111827]' : isNext ? 'bg-[#1f8cff]' : 'bg-[#c4c6ca]'
                    }`}
                  />
                </div>
              );
            })}
          </div>
          {prefixHint && (
            <p className="text-[11px] font-semibold text-[#f04832] text-center mt-2">
              Pick a letter first: I, S, J, K, or L
            </p>
          )}
        </div>

        {/* Book Bus Ticket >> Button */}
        <div className="px-5 mb-4">
          <button
            type="button"
            disabled={!isCodeComplete}
            onClick={() => openConfirmationForCode(codeChars)}
            className={`w-full h-[52px] rounded-[16px] flex items-center justify-center gap-1.5 text-[15.5px] font-bold transition-all ${
              isCodeComplete
                ? 'bg-gradient-to-r from-[#1f8cff] via-[#4a5cff] to-[#6a4cff] text-white shadow-[0_8px_20px_rgba(74,92,255,0.38)] active:scale-[0.98] cursor-pointer'
                : 'bg-[#cbcbcb] text-white cursor-not-allowed'
            }`}
          >
            <span>Book Bus Ticket</span>
            <ChevronsRight className="w-5 h-5 stroke-[2.3]" />
          </button>
        </div>

        {/* Letter Prefix Row: I S J K L */}
        <div className="px-2.5 grid grid-cols-5 gap-2 mb-3">
          {LETTER_PREFIXES.map((letter) => {
            const isSelected = codeChars[0] === letter;
            return (
              <button
                key={letter}
                type="button"
                onClick={() => handlePrefixTap(letter)}
                className={`h-[46px] rounded-[20px] border text-[20px] font-bold font-mono flex items-center justify-center transition-all active:scale-95 cursor-pointer ${
                  isSelected
                    ? 'bg-[#eef4ff] border-[#1f8cff] text-[#1d4ed8] shadow-xs'
                    : 'bg-white border-slate-200/90 text-[#5f6368] hover:bg-slate-50'
                }`}
              >
                {letter}
              </button>
            );
          })}
        </div>

        {/* Custom 3x4 Numeric Keypad */}
        <div className="grid grid-cols-3 text-center">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigitTap(digit)}
              className={`h-[56px] bg-[#fafafa] hover:bg-[#f1f3f5] active:bg-[#e8ebee] text-[24px] font-mono font-bold transition-colors cursor-pointer ${
                hasPrefix ? 'text-[#374151]' : 'text-[#bfc3c8]'
              }`}
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              setCodeChars([]);
              setPrefixHint(false);
            }}
            className="h-[56px] bg-white hover:bg-slate-50 active:bg-slate-100 text-[16px] font-mono font-bold text-[#4b5563] transition-colors cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => handleDigitTap('0')}
            className={`h-[56px] bg-[#fafafa] hover:bg-[#f1f3f5] active:bg-[#e8ebee] text-[24px] font-mono font-bold transition-colors cursor-pointer ${
              hasPrefix ? 'text-[#374151]' : 'text-[#bfc3c8]'
            }`}
          >
            0
          </button>
          <button
            type="button"
            onClick={() => setCodeChars((prev) => prev.slice(0, -1))}
            aria-label="Backspace"
            className="h-[56px] bg-white hover:bg-slate-50 active:bg-slate-100 text-[#4b5563] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Delete className="w-6 h-6 stroke-[1.9]" />
          </button>
        </div>

        {/* Bottom Android Gesture Handle */}
        <div
          aria-hidden="true"
          className="mx-auto mt-2 w-[104px] h-[4px] rounded-full bg-[#5f6368]/70"
        />
      </div>
    </motion.div>
  );
};

export default QrScannerOverlay;
