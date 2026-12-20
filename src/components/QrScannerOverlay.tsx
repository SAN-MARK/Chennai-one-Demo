import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import jsQR from 'jsqr';
import {
  ArrowLeft,
  ChevronsRight,
  Delete,
  ArrowUpDown,
  MapPin,
  CheckCircle2,
  Bus,
  Ticket,
  Camera,
} from 'lucide-react';

export interface BookedBusTicketInfo {
  busCode: string;
  routeNumber: string;
  source: string;
  destination: string;
  price: number;
}

interface QrScannerOverlayProps {
  initialMode?: 'otp' | 'scan';
  onClose: () => void;
  onSuccess?: (ticketInfo: BookedBusTicketInfo) => void;
}

const LETTER_PREFIXES = ['I', 'S', 'J', 'K', 'L'] as const;

const ROUTE_BY_PREFIX: Record<string, { routeNumber: string; stops: string[] }> = {
  I: {
    routeNumber: '21G',
    stops: [
      'Broadway Terminal',
      'Chennai Central',
      'Saidapet',
      'Guindy Estate',
      'Chromepet',
      'Tambaram West Bus Stand',
    ],
  },
  S: {
    routeNumber: '102',
    stops: [
      'Broadway Terminal',
      'Marina Beach',
      'Adyar Depot',
      'Thiruvanmiyur',
      'Sholinganallur P.U. Office',
      'Siruseri IT Park',
    ],
  },
  J: {
    routeNumber: '19B',
    stops: [
      'Saidapet',
      'Velachery',
      'Guru Nanak College',
      'Pallikaranai',
      'Medavakkam Rd.Jn',
      'Kelambakkam',
    ],
  },
  K: {
    routeNumber: '570',
    stops: [
      'CMBT Koyambedu',
      'Ashok Pillar',
      'Guindy Estate',
      'Velachery',
      'Sholinganallur P.U. Office',
      'Sithalapakkam',
    ],
  },
  L: {
    routeNumber: 'M70',
    stops: [
      'Tambaram West Bus Stand',
      'Chithalapakkam Junction',
      'Medavakkam Rd.Jn',
      'Velachery',
      'Adyar Depot',
      'Thiruvanmiyur',
    ],
  },
};

/** Small blue MTC OTP sticker badge matching the screenshot */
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
    {/* Soft translucent blue wave arc on right */}
    <path d="M62 4 C82 10 88 26 78 46 L92 52 L92 0 Z" fill="#3b82f6" opacity="0.45" />
    <circle cx="80" cy="26" r="19" fill="none" stroke="#60a5fa" strokeWidth="6" opacity="0.55" />
    {/* White dashed divider at top left */}
    <rect x="10" y="10" width="44" height="3.5" rx="2" fill="#93c5fd" opacity="0.45" />
    {/* 4 white asterisks */}
    <g fill="#ffffff" fontSize="18" fontWeight="900" fontFamily="system-ui, sans-serif">
      <text x="10" y="34">*</text>
      <text x="24" y="34">*</text>
      <text x="38" y="34">*</text>
      <text x="52" y="34">*</text>
    </g>
    {/* Subtle bottom dots */}
    <rect x="10" y="40" width="22" height="3" rx="1.5" fill="#93c5fd" opacity="0.35" />
    <rect x="38" y="40" width="16" height="3" rx="1.5" fill="#93c5fd" opacity="0.35" />
  </svg>
);

/** Compact illustrated Thiruvalluvar emblem for the Thirukkural quote pill */
const ThiruvalluvarAvatarSvg = () => (
  <svg viewBox="0 0 44 48" className="w-[34px] h-[38px] shrink-0" aria-hidden="true">
    <circle cx="22" cy="40" r="12" fill="#fff7ed" />
    {/* Robe */}
    <path d="M10 44 C10 31 15 26 22 26 C29 26 34 31 34 44 Z" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1" />
    {/* Saffron sash */}
    <path d="M15 28 L31 40 L27 44 L13 31 Z" fill="#fb923c" opacity="0.85" />
    {/* Scroll / palm leaf */}
    <rect x="20" y="34" width="14" height="6" rx="2" fill="#fcd34d" stroke="#d97706" strokeWidth="0.7" transform="rotate(-14 27 37)" />
    {/* Face */}
    <ellipse cx="22" cy="17" rx="6.5" ry="7.2" fill="#f4b183" />
    {/* Hair bun & beard */}
    <circle cx="22" cy="8.5" r="4" fill="#374151" />
    <path d="M16 14 C16 8.5 28 8.5 28 14 C28 12 16 12 16 14 Z" fill="#374151" />
    <path d="M16 19 C16 26 22 29 22 29 C22 29 28 26 28 19 C26 22 18 22 16 19 Z" fill="#1f2937" />
    {/* Vibhuti forehead lines */}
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
  const [step, setStep] = useState<'code' | 'stops' | 'success'>('code');
  const [codeChars, setCodeChars] = useState<string[]>([]);
  const [prefixHint, setPrefixHint] = useState(false);

  // Stop selection state (Step 2)
  const [boardingStop, setBoardingStop] = useState('');
  const [dropStop, setDropStop] = useState('');
  const [issuedTicket, setIssuedTicket] = useState<BookedBusTicketInfo | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const hasPrefix = codeChars.length >= 1 && LETTER_PREFIXES.includes(codeChars[0] as any);
  const isCodeComplete = codeChars.length === 5;
  const activeRouteInfo = hasPrefix ? ROUTE_BY_PREFIX[codeChars[0]] : ROUTE_BY_PREFIX.S;

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  // Open live camera-style QR scan stream when Scan QR pill is active
  useEffect(() => {
    if (!isScanningQr) {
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
                  : ['S', '4', '8', '2', '1'];
                setCodeChars(parsed);
                setIsScanningQr(false);
                stopCamera();
                const info = ROUTE_BY_PREFIX[parsed[0]] || ROUTE_BY_PREFIX.S;
                setBoardingStop(info.stops[0]);
                setDropStop(info.stops[Math.min(2, info.stops.length - 1)]);
                setStep('stops');
                return;
              }
            }
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch {
        // Gracefully remain in simulated live viewfinder mode
        setCameraActive(false);
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      stopCamera();
    };
  }, [isScanningQr, stopCamera]);

  const handlePrefixTap = (letter: string) => {
    setPrefixHint(false);
    setCodeChars((prev) => {
      if (prev.length === 0) return [letter];
      return [letter, ...prev.slice(1, 5)];
    });
  };

  const handleDigitTap = (digit: string) => {
    if (!hasPrefix) {
      // Gently prompt user to pick a letter prefix first (I/S/J/K/L)
      setPrefixHint(true);
      setTimeout(() => setPrefixHint(false), 1200);
      return;
    }
    setCodeChars((prev) => {
      if (prev.length >= 5) return prev;
      return [...prev, digit];
    });
  };

  const handleClear = () => {
    setCodeChars([]);
    setPrefixHint(false);
  };

  const handleBackspace = () => {
    setCodeChars((prev) => prev.slice(0, -1));
  };

  const handleProceedToStops = () => {
    if (!isCodeComplete) return;
    setIsScanningQr(false);
    stopCamera();
    const route = ROUTE_BY_PREFIX[codeChars[0]] || ROUTE_BY_PREFIX.S;
    setBoardingStop(route.stops[0]);
    setDropStop(route.stops[Math.min(3, route.stops.length - 1)]);
    setStep('stops');
  };

  const handleSimulateQrDetect = () => {
    const sample = ['S', '4', '8', '2', '1'];
    setCodeChars(sample);
    setIsScanningQr(false);
    stopCamera();
    const route = ROUTE_BY_PREFIX.S;
    setBoardingStop(route.stops[0]);
    setDropStop(route.stops[4]);
    setStep('stops');
  };

  const calculatedFare = (() => {
    const stops = activeRouteInfo.stops;
    const i = stops.indexOf(boardingStop);
    const j = stops.indexOf(dropStop);
    if (i === -1 || j === -1 || i === j) return 10;
    return Math.max(5, Math.abs(j - i) * 6 + 7);
  })();

  const handleConfirmBooking = () => {
    if (!boardingStop || !dropStop || boardingStop === dropStop) return;
    const info: BookedBusTicketInfo = {
      busCode: codeChars.join(''),
      routeNumber: activeRouteInfo.routeNumber,
      source: boardingStop,
      destination: dropStop,
      price: calculatedFare,
    };
    setIssuedTicket(info);
    setStep('success');
    if (onSuccess) {
      onSuccess(info);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.2 }}
      className="absolute inset-0 z-50 bg-black flex flex-col justify-between overflow-hidden select-none font-sans"
    >
      {/* Hidden canvas for jsQR frame decoding */}
      <canvas ref={canvasRef} className="hidden" />

      {/* TOP PURE BLACK VIEWFINDER AREA */}
      <div className="relative flex-1 min-h-[34%] bg-black flex flex-col items-center justify-center overflow-hidden">
        {/* Live camera feed when Scan QR is toggled on */}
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

        {/* Viewfinder brackets: exact 2 top brackets in OTP mode, full 4-corner live scan box when Scan QR active */}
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
              onClick={handleSimulateQrDetect}
              className="text-[11px] font-semibold text-sky-300 underline cursor-pointer"
            >
              Tap to simulate QR scan (S4821)
            </button>
          </div>
        )}

        {/* Bottom row inside black camera zone: Circular Back button + Scan QR pill */}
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
              isScanningQr
                ? 'bg-[#0066cc] text-white'
                : 'bg-white text-[#0066cc]'
            }`}
          >
            {/* Compact QR viewfinder icon */}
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
        <AnimatePresence mode="wait">
          {step === 'code' && (
            <motion.div
              key="step-code"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.16 }}
              className="flex flex-col"
            >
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

              {/* 5-Digit Bus Number Code Slots (1 Letter Prefix + 4 Digits) */}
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
                            char
                              ? 'bg-[#111827]'
                              : isNext
                                ? 'bg-[#1f8cff]'
                                : 'bg-[#c4c6ca]'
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
                  onClick={handleProceedToStops}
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

                {/* Bottom Row: Clear | 0 | Backspace */}
                <button
                  type="button"
                  onClick={handleClear}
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
                  onClick={handleBackspace}
                  aria-label="Backspace"
                  className="h-[56px] bg-white hover:bg-slate-50 active:bg-slate-100 text-[#4b5563] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Delete className="w-6 h-6 stroke-[1.9]" />
                </button>
              </div>
            </motion.div>
          )}

          {step === 'stops' && (
            <motion.div
              key="step-stops"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.18 }}
              className="px-5 pt-1 pb-4 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#1d4ed8] bg-[#eef4ff] px-2.5 py-1 rounded-full">
                    <Bus className="w-3.5 h-3.5" />
                    Bus {codeChars.join('')} • Route {activeRouteInfo.routeNumber}
                  </span>
                  <h3 className="text-lg font-extrabold text-slate-900 mt-2">
                    Select Boarding & Drop Stops
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('code')}
                  className="text-xs font-bold text-[#0066cc] underline cursor-pointer"
                >
                  Change code
                </button>
              </div>

              <div className="relative bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-3">
                <div>
                  <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 mb-1">
                    <MapPin className="w-3 h-3 text-emerald-600" /> Boarding Stop
                  </label>
                  <select
                    value={boardingStop}
                    onChange={(e) => setBoardingStop(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-[#1f8cff]"
                  >
                    {activeRouteInfo.stops.map((stop) => (
                      <option key={stop} value={stop}>
                        {stop}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-end -my-1">
                  <button
                    type="button"
                    onClick={() => {
                      const prevFrom = boardingStop;
                      setBoardingStop(dropStop);
                      setDropStop(prevFrom);
                    }}
                    aria-label="Swap stops"
                    className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:text-[#1f8cff] cursor-pointer shadow-xs"
                  >
                    <ArrowUpDown className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 mb-1">
                    <MapPin className="w-3 h-3 text-[#f04832]" /> Drop Stop
                  </label>
                  <select
                    value={dropStop}
                    onChange={(e) => setDropStop(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-[#1f8cff]"
                  >
                    {activeRouteInfo.stops.map((stop) => (
                      <option key={stop} value={stop}>
                        {stop}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-slate-500">Estimated MTC Fare</span>
                <span className="text-2xl font-extrabold text-slate-900 font-mono">
                  ₹{calculatedFare}
                </span>
              </div>

              {boardingStop === dropStop && (
                <p className="text-xs font-semibold text-[#f04832] text-center">
                  Please choose two different stops.
                </p>
              )}

              <button
                type="button"
                disabled={boardingStop === dropStop}
                onClick={handleConfirmBooking}
                className={`w-full h-[52px] rounded-[16px] text-white font-bold text-[15.5px] flex items-center justify-center gap-2 transition-all ${
                  boardingStop === dropStop
                    ? 'bg-slate-300 cursor-not-allowed'
                    : 'bg-gradient-to-r from-[#1f8cff] via-[#4a5cff] to-[#6a4cff] shadow-[0_8px_20px_rgba(74,92,255,0.35)] active:scale-[0.98] cursor-pointer'
                }`}
              >
                <Ticket className="w-4.5 h-4.5" />
                <span>Pay ₹{calculatedFare} & Issue Ticket</span>
              </button>
            </motion.div>
          )}

          {step === 'success' && issuedTicket && (
            <motion.div
              key="step-success"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className="px-6 py-6 text-center space-y-4"
            >
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-extrabold text-slate-900">Ticket Issued!</h3>
                <p className="text-xs font-medium text-slate-500">
                  Your active ticket is now saved at the top of Past Tickets.
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Bus Code</span>
                  <span className="font-mono font-bold text-slate-900">
                    {issuedTicket.busCode} ({issuedTicket.routeNumber})
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500 font-medium shrink-0">Route</span>
                  <span className="font-bold text-slate-900 text-right truncate">
                    {issuedTicket.source} → {issuedTicket.destination}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Fare Paid</span>
                  <span className="font-mono font-extrabold text-emerald-700">
                    ₹{issuedTicket.price}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full h-[50px] rounded-[16px] bg-gradient-to-r from-[#1f8cff] via-[#4a5cff] to-[#6a4cff] text-white font-bold text-sm shadow-lg active:scale-[0.98] transition-transform cursor-pointer"
              >
                View My Tickets
              </button>
            </motion.div>
          )}
        </AnimatePresence>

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
