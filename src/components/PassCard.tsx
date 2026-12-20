import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MtcPass } from '../types';
import {
  Camera,
  Check,
  Copy,
  WifiOff,
  X,
  FileText,
  CalendarClock,
  BadgeCheck,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';

/** Antique embossed top-left MTC ribbon emblem */
const MtcRibbonSealSvg = () => (
  <svg viewBox="0 0 100 100" className="w-[52px] h-[52px] select-none drop-shadow-[0_2px_3px_rgba(68,45,0,0.45)]">
    <defs>
      <linearGradient id="ribbonGold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fff0a6" />
        <stop offset="32%" stopColor="#c89b28" />
        <stop offset="68%" stopColor="#7a5808" />
        <stop offset="100%" stopColor="#ebd074" />
      </linearGradient>
      <linearGradient id="ribbonDark" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#4f3702" />
        <stop offset="100%" stopColor="#261900" />
      </linearGradient>
    </defs>

    {/* Ribbon tails */}
    <path d="M8 50 L25 34 L31 50 L25 66 Z" fill="url(#ribbonGold)" stroke="url(#ribbonDark)" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M92 50 L75 34 L69 50 L75 66 Z" fill="url(#ribbonGold)" stroke="url(#ribbonDark)" strokeWidth="1.6" strokeLinejoin="round" />

    {/* Outer medal */}
    <circle cx="50" cy="50" r="36" fill="url(#ribbonGold)" stroke="url(#ribbonDark)" strokeWidth="1.8" />
    <circle cx="50" cy="50" r="31" fill="none" stroke="url(#ribbonDark)" strokeWidth="0.9" strokeDasharray="2 2.2" />
    <circle cx="50" cy="50" r="27" fill="none" stroke="url(#ribbonDark)" strokeWidth="0.8" />

    {/* Center banner */}
    <rect x="12" y="38" width="76" height="24" rx="2.5" fill="url(#ribbonGold)" stroke="url(#ribbonDark)" strokeWidth="1.7" />
    <line x1="16" y1="42" x2="84" y2="42" stroke="url(#ribbonDark)" strokeWidth="0.8" opacity="0.8" />
    <line x1="16" y1="58" x2="84" y2="58" stroke="url(#ribbonDark)" strokeWidth="0.8" opacity="0.8" />
    <line x1="17" y1="38" x2="17" y2="62" stroke="url(#ribbonDark)" strokeWidth="0.9" opacity="0.7" />
    <line x1="83" y1="38" x2="83" y2="62" stroke="url(#ribbonDark)" strokeWidth="0.9" opacity="0.7" />

    <text
      x="50"
      y="55.5"
      textAnchor="middle"
      fill="#3d2900"
      fontSize="16"
      fontWeight="900"
      fontFamily="system-ui, -apple-system, sans-serif"
      letterSpacing="1.1"
    >
      MTC
    </text>
  </svg>
);

/** Fine stippled Chennai transit & architectural watermark etched on the gold foil card */
const GoldPlateWatermarkSvg = () => (
  <svg
    viewBox="0 0 380 600"
    preserveAspectRatio="xMidYMid slice"
    className="absolute inset-0 w-full h-full pointer-events-none select-none opacity-[0.26]"
    aria-hidden="true"
  >
    <defs>
      <pattern id="microStipple" width="12" height="12" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="0.65" fill="#6d4f08" opacity="0.5" />
        <circle cx="8" cy="7" r="0.5" fill="#5e4305" opacity="0.35" />
      </pattern>
    </defs>

    <rect width="380" height="600" fill="url(#microStipple)" />

    {/* Etched Chennai skyline / depot / route contours */}
    <g fill="none" stroke="#6d4f08" strokeWidth="1" strokeDasharray="2 3">
      {/* Top-right dotted gopuram / metro roof outline */}
      <path d="M270 28 H350 V72 H270 Z" />
      <path d="M282 28 L310 6 L338 28" />
      <line x1="286" y1="42" x2="334" y2="42" />
      <line x1="286" y1="54" x2="334" y2="54" />
      <line x1="286" y1="66" x2="334" y2="66" />

      {/* Left organic transit contour rings */}
      <circle cx="38" cy="240" r="88" opacity="0.45" />
      <circle cx="38" cy="240" r="66" opacity="0.55" />
      <path d="M-10 385 Q55 340 96 420 T160 510" />
      <path d="M-20 430 Q62 385 112 458 T188 560" />

      {/* Right side stippled tower + curve */}
      <path d="M292 268 H366 V412 H292 Z" opacity="0.6" />
      <path d="M306 286 H352 M306 306 H352 M306 326 H352 M306 346 H352 M306 366 H352" opacity="0.5" />
      <path d="M262 195 Q335 205 385 255" opacity="0.55" />
      <path d="M268 455 Q325 432 390 482" opacity="0.5" />

      {/* Bottom etched thumb/road emblem */}
      <circle cx="190" cy="542" r="95" opacity="0.32" />
      <circle cx="190" cy="542" r="72" opacity="0.28" />
      <path d="M12 520 Q100 492 180 516 T372 496" opacity="0.45" />
      <path d="M20 554 Q112 526 196 548 T366 532" opacity="0.35" />

      {/* Tiny diamond sparkles */}
      <path d="M328 242 L331 249 L338 252 L331 255 L328 262 L325 255 L318 252 L325 249 Z" strokeDasharray="none" opacity="0.5" />
      <path d="M62 152 L64 157 L69 159 L64 161 L62 166 L60 161 L55 159 L60 157 Z" strokeDasharray="none" opacity="0.45" />
      <path d="M250 112 L252 117 L257 119 L252 121 L250 126 L248 121 L243 119 L248 117 Z" strokeDasharray="none" opacity="0.45" />
    </g>

    {/* Subtle horizontal brushed foil lines */}
    <g stroke="#fff8d6" strokeWidth="0.6" opacity="0.22">
      <line x1="0" y1="92" x2="380" y2="92" />
      <line x1="0" y1="210" x2="380" y2="210" />
      <line x1="0" y1="358" x2="380" y2="358" />
      <line x1="0" y1="484" x2="380" y2="484" />
    </g>
  </svg>
);

/** Embossed gold circular MONTHLY PASS foil stamp peeking behind the right upper side of the capsule */
const MonthlyPassStampSvg = ({ amount }: { amount: number }) => (
  <svg
    viewBox="0 0 120 120"
    className="w-[96px] h-[96px] select-none drop-shadow-[0_3px_6px_rgba(92,62,0,0.35)]"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="stampFoilGrad" x1="15%" y1="10%" x2="85%" y2="90%">
        <stop offset="0%" stopColor="#fff9d2" />
        <stop offset="28%" stopColor="#f3d678" />
        <stop offset="56%" stopColor="#d1a634" />
        <stop offset="82%" stopColor="#fce899" />
        <stop offset="100%" stopColor="#a77912" />
      </linearGradient>
      <path id="monthlyTopArc" d="M 18,60 A 42,42 0 1,1 102,60" />
      <path id="monthlyBottomArc" d="M 102,60 A 42,42 0 1,1 18,60" />
    </defs>

    {/* Outer foil disc */}
    <circle cx="60" cy="60" r="54" fill="url(#stampFoilGrad)" stroke="#b3881f" strokeWidth="1.2" opacity="0.92" />
    <circle cx="60" cy="60" r="47" fill="none" stroke="#8a6209" strokeWidth="0.9" strokeDasharray="2 2" opacity="0.55" />
    <circle cx="60" cy="60" r="34" fill="none" stroke="#8a6209" strokeWidth="1.2" opacity="0.45" />
    <circle cx="60" cy="60" r="30" fill="#f9e594" opacity="0.35" />

    {/* Curved stamp text */}
    <text
      fontSize="9.8"
      fontWeight="800"
      fill="#745106"
      letterSpacing="1.6"
      opacity="0.72"
      fontFamily="system-ui, sans-serif"
    >
      <textPath href="#monthlyTopArc" startOffset="50%" textAnchor="middle">
        MONTHLY PASS
      </textPath>
    </text>
    <text
      fontSize="9.5"
      fontWeight="800"
      fill="#745106"
      letterSpacing="1.8"
      opacity="0.68"
      fontFamily="ui-monospace, monospace"
    >
      <textPath href="#monthlyBottomArc" startOffset="50%" textAnchor="middle">
        ₹{amount} · MTC
      </textPath>
    </text>

    {/* Subtle bus/tick emblem inside */}
    <path
      d="M44 63 L55 74 L77 48"
      fill="none"
      stroke="#7a5608"
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.42"
    />
  </svg>
);

/** Authorized issuing officer handwritten black ink signature */
const OfficerSignatureSvg = () => (
  <svg
    viewBox="0 0 130 56"
    className="w-[104px] h-[44px] pointer-events-none select-none overflow-visible"
    aria-hidden="true"
  >
    <path
      d="M14 28 C18 14, 24 8, 22 48 M6 23 C22 18, 42 16, 62 19 M24 27 C34 15, 36 33, 29 31 C26 30, 38 20, 46 25 C50 28, 56 17, 68 18 C75 18, 86 15, 96 14"
      fill="none"
      stroke="#141414"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.9"
    />
    <path
      d="M19 16 C35 28, 42 40, 48 44 M29 19 C32 25, 34 33, 35 37 M52 15 C64 13, 80 12, 92 10"
      fill="none"
      stroke="#1a1a1a"
      strokeWidth="1.15"
      strokeLinecap="round"
      opacity="0.82"
    />
  </svg>
);

/** Sculpted 3D molten gold wax seal stamp with deeply embossed MTC lettering */
const WaxSealMtcSvg = ({ shimmerX = 32, shimmerY = 26 }: { shimmerX?: number; shimmerY?: number }) => (
  <svg
    viewBox="0 0 128 128"
    className="w-[82px] h-[82px] select-none drop-shadow-[0_7px_9px_rgba(32,20,0,0.62)]"
    aria-label="Official MTC 3D Gold Wax Seal"
  >
    <defs>
      {/* Dynamic specular wax outer metallic gradient */}
      <radialGradient id="waxRimGrad" cx={`${shimmerX}%`} cy={`${shimmerY}%`} r="74%">
        <stop offset="0%" stopColor="#fff9cc" />
        <stop offset="18%" stopColor="#f8de70" />
        <stop offset="44%" stopColor="#c99519" />
        <stop offset="70%" stopColor="#6c4902" />
        <stop offset="88%" stopColor="#3b2600" />
        <stop offset="100%" stopColor="#a87c14" />
      </radialGradient>

      {/* Outer glossy ridge highlight */}
      <linearGradient id="waxRidgeBevel" x1="12%" y1="8%" x2="88%" y2="92%">
        <stop offset="0%" stopColor="#fffbe0" stopOpacity="0.95" />
        <stop offset="32%" stopColor="#e5ba3b" stopOpacity="0.5" />
        <stop offset="68%" stopColor="#3d2800" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#f2cf5b" stopOpacity="0.7" />
      </linearGradient>

      {/* Recessed circular moat shadow */}
      <radialGradient id="waxMoatGrad" cx="62%" cy="66%" r="58%">
        <stop offset="0%" stopColor="#f7d65e" />
        <stop offset="52%" stopColor="#b98611" />
        <stop offset="82%" stopColor="#503500" />
        <stop offset="100%" stopColor="#261700" />
      </radialGradient>

      {/* Convex stamped central face */}
      <radialGradient id="waxFaceGrad" cx={`${Math.max(15, shimmerX - 4)}%`} cy={`${Math.max(12, shimmerY - 4)}%`} r="72%">
        <stop offset="0%" stopColor="#fff5ba" />
        <stop offset="28%" stopColor="#e9bd3e" />
        <stop offset="62%" stopColor="#b07d0f" />
        <stop offset="92%" stopColor="#6a4802" />
        <stop offset="100%" stopColor="#8b6209" />
      </radialGradient>

      {/* Embossed letter face gradient */}
      <linearGradient id="mtcEmbossGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fffbe0" />
        <stop offset="45%" stopColor="#e3b63a" />
        <stop offset="100%" stopColor="#8f6306" />
      </linearGradient>

      <filter id="sealInnerDepth" x="-15%" y="-15%" width="130%" height="130%">
        <feGaussianBlur stdDeviation="1.4" result="blur" />
        <feOffset dx="0.8" dy="1.4" result="offsetBlur" />
        <feComposite in="SourceGraphic" in2="offsetBlur" operator="over" />
      </filter>
    </defs>

    {/* Organic sculpted melted gold wax outer contour */}
    <path
      d="M64 7 C80 6, 94 11, 105 23 C114 33, 121 48, 120 64 C120 82, 113 96, 100 107 C88 117, 75 122, 60 120 C44 119, 30 112, 20 101 C10 89, 7 75, 8 59 C9 42, 16 28, 28 19 C38 11, 50 8, 64 7 Z"
      fill="url(#waxRimGrad)"
      stroke="#4b3100"
      strokeWidth="1.2"
    />

    {/* Thick raised melted wax lip undulations */}
    <path
      d="M64 12 C78 11, 92 16, 101 27 C109 37, 115 50, 114 64 C114 78, 107 93, 96 102 C85 111, 72 116, 60 114 C46 113, 33 106, 25 96 C16 86, 13 73, 14 59 C15 44, 21 32, 32 24 C41 16, 52 13, 64 12 Z"
      fill="none"
      stroke="url(#waxRidgeBevel)"
      strokeWidth="6.5"
      opacity="0.85"
    />

    {/* Glossy bright upper-left melted wax highlight streak */}
    <path
      d="M25 46 C27 29, 41 17, 62 15 C74 14, 84 17, 92 24"
      fill="none"
      stroke="#fffce2"
      strokeWidth="3.2"
      strokeLinecap="round"
      opacity="0.72"
    />

    {/* Deep recessed wax trough ring */}
    <circle cx="64" cy="64" r="41" fill="url(#waxMoatGrad)" stroke="#3d2700" strokeWidth="1.6" />

    {/* Inner pressed ridge & convex gold face */}
    <circle cx="64" cy="64" r="37.5" fill="url(#waxFaceGrad)" stroke="#fae07c" strokeWidth="1.2" />
    <circle cx="64" cy="64" r="34" fill="none" stroke="#6d4902" strokeWidth="1" opacity="0.65" />

    {/* Curved micro specular glaze across face */}
    <path
      d="M36 48 A31 31 0 0 1 82 36"
      fill="none"
      stroke="#fffbe5"
      strokeWidth="2.8"
      strokeLinecap="round"
      opacity="0.58"
    />

    {/* Bottom-right bounce rim light */}
    <path
      d="M44 96 A34 34 0 0 0 96 76"
      fill="none"
      stroke="#ffe98f"
      strokeWidth="1.6"
      strokeLinecap="round"
      opacity="0.55"
    />

    {/* Deeply Embossed MTC Letters: shadow -> bright bevel -> raised gold face */}
    <g
      fontFamily="system-ui, -apple-system, 'Arial Narrow', sans-serif"
      fontWeight="900"
      fontSize="30"
      textAnchor="middle"
      letterSpacing="-0.5"
    >
      <text x="65.6" y="75.8" fill="#3a2400" opacity="0.88">
        MTC
      </text>
      <text x="62.9" y="73.2" fill="#fffbe0" opacity="0.85">
        MTC
      </text>
      <text x="64" y="74.4" fill="url(#mtcEmbossGrad)" filter="url(#sealInnerDepth)">
        MTC
      </text>
    </g>
  </svg>
);

/** Exact tilted royal-blue "Pass Activated!" sticker with oversized lime-green Chennai One "1" emblem */
const PassActivatedStickerSvg = ({ isActive }: { isActive: boolean }) => (
  <svg
    viewBox="0 0 184 92"
    className="w-[126px] h-[63px] select-none drop-shadow-[0_6px_12px_rgba(0,18,56,0.34)]"
    aria-label={isActive ? 'Pass Activated!' : 'Pass Expired'}
  >
    <defs>
      <clipPath id="activatedStickerClip">
        <rect x="6" y="6" width="172" height="80" rx="14" ry="14" />
      </clipPath>
      <linearGradient id="activatedBlueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={isActive ? '#0070f3' : '#475569'} />
        <stop offset="100%" stopColor={isActive ? '#0056d2' : '#334155'} />
      </linearGradient>
      <linearGradient id="stickerGloss" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="50%" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
    </defs>

    {/* Crisp white sticker outer frame */}
    <rect x="1.5" y="1.5" width="181" height="89" rx="17.5" ry="17.5" fill="#ffffff" />

    {/* Clipped royal-blue interior */}
    <g clipPath="url(#activatedStickerClip)">
      <rect x="6" y="6" width="172" height="80" fill="url(#activatedBlueGrad)" />

      {/* Giant cropped lime-green Chennai One "1" curved arch logo on the right */}
      <g
        fill="none"
        stroke={isActive ? '#b4e32a' : '#fbbf24'}
        strokeLinecap="butt"
        strokeLinejoin="round"
        opacity={isActive ? '0.96' : '0.9'}
      >
        {/* Outer sweeping open circle arc bleeding cleanly to top/bottom sticker edges */}
        <path
          d="M 140 2 A 44 44 0 1 0 176 74"
          strokeWidth="12.5"
        />
        {/* Bold stylized "1" stem + angled serif */}
        <path
          d="M 145 33 L 160 22 L 160 72"
          strokeWidth="11.5"
        />
      </g>

      {/* Bold white stacked label on the left */}
      <text
        x="17"
        y="40"
        fill="#ffffff"
        fontSize="23"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, 'Plus Jakarta Sans', sans-serif"
        letterSpacing="-0.4"
      >
        Pass
      </text>
      <text
        x="17"
        y="69"
        fill="#ffffff"
        fontSize="24"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, 'Plus Jakarta Sans', sans-serif"
        letterSpacing="-0.5"
      >
        {isActive ? 'Activated!' : 'Expired!'}
      </text>

      {/* Subtle glossy sticker reflection */}
      <rect x="6" y="6" width="172" height="40" fill="url(#stickerGloss)" />
    </g>
  </svg>
);

/** Parse DD/MM/YYYY date strings into a local end-of-day Date object */
function parseValidityDate(validTo: string): Date | null {
  const parts = validTo.trim().split('/');
  if (parts.length !== 3) return null;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const year = parseInt(parts[2], 10);
  if (!day || !month || !year) return null;
  const dt = new Date(year, month - 1, day, 23, 59, 59, 999);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

interface PassCardProps {
  pass: MtcPass;
  onRenewClick: () => void;
  onPhotoUpload?: (url: string) => void;
  isOffline?: boolean;
}

export default function PassCard({
  pass,
  onRenewClick,
  onPhotoUpload,
  isOffline = false,
}: PassCardProps) {
  const [liveTime, setLiveTime] = useState<Date>(new Date());
  const [isQrZoomed, setIsQrZoomed] = useState<boolean>(false);
  const [isPhotoZoomed, setIsPhotoZoomed] = useState<boolean>(false);
  const [showChangePhotoPrompt, setShowChangePhotoPrompt] = useState<boolean>(false);
  const [showTermsModal, setShowTermsModal] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<boolean>(false);
  const [sealPressed, setSealPressed] = useState<boolean>(false);

  // Subtle interactive 3D foil tilt state
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 34, gy: 24 });

  const lastTapRef = useRef<number>(0);
  const singleTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Live clock tick every second
  useEffect(() => {
    const timer = setInterval(() => {
      setLiveTime(new Date());
    }, 1000);
    return () => {
      clearInterval(timer);
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
      }
    };
  }, []);

  // Compute live pass validity against current date
  const validityInfo = useMemo(() => {
    const expiry = parseValidityDate(pass.validTo);
    if (!expiry) {
      return { isActive: true, daysLeft: null as number | null };
    }
    const diffMs = expiry.getTime() - liveTime.getTime();
    const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return {
      isActive: diffMs >= 0,
      daysLeft: diffMs >= 0 ? daysLeft : 0,
    };
  }, [pass.validTo, liveTime]);

  // Single tap zooms selfie; double tap asks to change selfie photo
  const handlePhotoTap = () => {
    const now = Date.now();
    const DOUBLE_TAP_MS = 320;

    if (now - lastTapRef.current < DOUBLE_TAP_MS) {
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      lastTapRef.current = 0;
      setShowChangePhotoPrompt(true);
    } else {
      lastTapRef.current = now;
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
      }
      singleTapTimerRef.current = setTimeout(() => {
        setIsPhotoZoomed(true);
        singleTapTimerRef.current = null;
      }, 260);
    }
  };

  // Interactive foil sheen tracking
  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 5.5,
      ry: (px - 0.5) * 6.5,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    });
  };

  const resetCardTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 34, gy: 24 });
  };

  // Format date matching "Mar 25"
  const formatClockDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // Format time matching "16:24:48"
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const qrPayload = useMemo(
    () =>
      `MTC-PASS|NO:${pass.passNo}|NAME:${pass.name}|TYPE:${pass.type}|AMT:INR${pass.amount}|VALID:${pass.validTo}|STATUS:${validityInfo.isActive ? 'ACTIVE' : 'EXPIRED'}`,
    [pass.passNo, pass.name, pass.type, pass.amount, pass.validTo, validityInfo.isActive]
  );

  const handleCopyPassNo = () => {
    navigator.clipboard?.writeText(pass.passNo).catch(() => {});
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const handleSealTap = () => {
    setSealPressed(true);
    setTimeout(() => {
      setSealPressed(false);
      setIsQrZoomed(true);
    }, 180);
  };

  return (
    <div className="flex flex-col items-center w-full select-none" id="mtc-pass-card-container">
      {/* Offline cache notice banner */}
      {isOffline && (
        <div className="w-full max-w-[390px] mb-3 bg-amber-500/10 border border-amber-500/25 rounded-2xl p-3 flex items-center justify-between text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-amber-400" />
            <div>
              <p className="font-bold text-[11px] text-amber-300">Offline Pass Ready</p>
              <p className="text-[10px] text-amber-100/75 leading-tight">
                Live QR &amp; seal work offline from saved cache.
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono font-bold text-amber-300">Saved</span>
        </div>
      )}

      {/* === REALISTIC METALLIC GOLD MTC MONTHLY PASS === */}
      <div
        id="gold-card-body"
        onPointerMove={handleCardPointerMove}
        onPointerLeave={resetCardTilt}
        onPointerCancel={resetCardTilt}
        className="relative w-full max-w-[388px] aspect-[1/1.57] rounded-[30px] p-[3px] shadow-[0_26px_54px_-14px_rgba(145,104,8,0.58)] transition-transform duration-200 ease-out will-change-transform"
        style={{
          background:
            'linear-gradient(145deg, #fff6c9 0%, #dfc05a 18%, #7a5808 52%, #f4dc82 82%, #8b6509 100%)',
          transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* Inner brushed gold metallic plate */}
        <div
          className="relative w-full h-full rounded-[27px] px-4 pt-3.5 pb-2.5 flex flex-col justify-between overflow-hidden"
          style={{
            background:
              'linear-gradient(162deg, #f3e094 0%, #d2b253 28%, #b89432 58%, #dac06a 82%, #b59236 100%)',
          }}
        >
          {/* Etched Chennai transit blueprint watermark */}
          <GoldPlateWatermarkSvg />

          {/* Interactive foil sheen spotlight */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,252,222,0.42) 0%, rgba(255,244,185,0.12) 28%, rgba(255,255,255,0) 58%)`,
            }}
          />

          {/* Ambient soft foil shimmer sweep */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/14 to-transparent -translate-x-full animate-[shimmer_6s_infinite] pointer-events-none"
          />

          {/* Crisp inner top-left metallic highlight edge */}
          <div
            aria-hidden="true"
            className="absolute inset-[1px] rounded-[26px] border border-white/35 pointer-events-none"
          />

          {/* === TOP HEADER: MTC Ribbon Crest + Engraved PASS NO + Tamil Title === */}
          <div
            className="relative z-10 w-full flex flex-col items-center justify-center pt-0.5 min-h-[58px]"
            id="pass-header-section"
          >
            <div className="absolute left-0 top-[-2px]" id="mtc-logo-outer">
              <MtcRibbonSealSvg />
            </div>

            <div className="text-center pl-8 pr-2">
              <h3
                id="pass-number-text"
                className="font-mono font-extrabold text-[17px] tracking-[0.1em] leading-none text-[#e7cf7b] uppercase tabular-nums"
                style={{
                  WebkitTextStroke: '0.8px #4a3404',
                  textShadow: '0 1px 0 rgba(255,251,218,0.65), 0 -0.5px 0 rgba(56,38,0,0.45)',
                }}
              >
                PASS NO {pass.passNo}
              </h3>

              <p
                className="text-[11px] font-bold text-[#1f1907] mt-1.5 leading-[1.35] text-center"
                style={{ fontFamily: "'Noto Sans Tamil', system-ui, sans-serif" }}
              >
                விருப்பம் போல் பயணம் செய்யும்
                <br />
                மாதாந்திர சலுகைப் பயணச்சீட்டு
              </p>
            </div>
          </div>

          {/* === MIDDLE: White Arch Capsule + Peeking Embossed Monthly Pass Stamp === */}
          <div className="relative z-10 w-full flex items-center justify-center my-auto pt-1 pb-2">
            {/* Right-edge embossed gold stamp peeking behind the white capsule */}
            <div
              className="absolute right-[12px] top-[28px] z-0 rotate-[12deg] pointer-events-none"
              id="pass-golden-seal"
            >
              <MonthlyPassStampSvg amount={pass.amount} />
            </div>

            {/* Clean White Capsule Card */}
            <div
              id="pass-white-inner-card"
              className="relative z-10 bg-white w-[56%] max-w-[196px] rounded-[56px] px-4 pt-5 pb-6 shadow-[0_10px_24px_rgba(88,61,0,0.22)] border border-[#fff9df] flex flex-col items-center text-center"
            >
              {/* Selfie Photo: single tap zooms, double tap asks to change */}
              <button
                type="button"
                onClick={handlePhotoTap}
                className="relative w-[112px] h-[112px] rounded-[26px] overflow-hidden shadow-[0_6px_16px_rgba(15,23,42,0.16)] bg-slate-100 flex items-center justify-center group flex-shrink-0 cursor-pointer hover:scale-[1.03] active:scale-95 transition-transform outline-none"
                title="Tap to zoom photo, double tap to change selfie"
              >
                {pass.photoUrl ? (
                  <img
                    src={pass.photoUrl}
                    alt="Pass Holder Profile"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center p-2 text-slate-400">
                    <svg
                      viewBox="0 0 24 24"
                      className="w-16 h-16 stroke-slate-300 fill-slate-200/50 stroke-[1.2]"
                    >
                      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5-4-8-4z" />
                    </svg>
                    <span className="text-[8px] text-slate-400 font-bold uppercase tracking-wide -mt-1">
                      Add Selfie
                    </span>
                  </div>
                )}

                {/* Subtle hover hint */}
                <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-0.5 transition-opacity">
                  <Camera className="w-4 h-4 text-amber-300" />
                  <span className="text-[6.5px] text-white font-bold uppercase tracking-wider leading-tight px-1">
                    Tap: Zoom
                    <br />
                    2× Tap: Change
                  </span>
                </div>
              </button>

              {/* Fare Price */}
              <div className="mt-4" id="pass-amount-display">
                <span className="text-[28px] font-bold text-[#1d2028] tracking-tight tabular-nums leading-none">
                  ₹{pass.amount}
                </span>
              </div>

              {/* Subtle Dashed Divider */}
              <div className="w-full border-t border-dashed border-slate-200 my-3.5" />

              {/* Valid Till */}
              <div id="pass-valid-duration" className="pb-1">
                <p className="text-[10.5px] font-semibold tracking-[0.2em] text-slate-400 uppercase leading-none">
                  VALID TILL
                </p>
                <p className="text-[20px] font-extrabold text-[#1d2028] mt-1.5 whitespace-nowrap tracking-tight tabular-nums leading-none">
                  {pass.validTo}
                </p>
              </div>
            </div>
          </div>

          {/* === BOTTOM ROW: Live Clock | Signature + 3D MTC Wax Seal + Tilted "Pass Activated!" Sticker | Real QR === */}
          <div className="relative z-10 w-full flex flex-col items-center pt-5">
            <div className="relative w-full flex items-end justify-between gap-1.5 pb-1">
              {/* Left: Live Date & Clock White Pill */}
              <div
                id="activation-clock-badge"
                className="bg-white rounded-[16px] px-2.5 py-2 shadow-[0_4px_12px_rgba(74,52,0,0.18)] border border-white/80 flex flex-col items-center justify-center min-w-[88px] h-[54px] shrink-0"
              >
                <span className="text-[11px] font-mono font-semibold text-slate-700 tracking-[0.02em] leading-none tabular-nums">
                  {formatClockDate(liveTime)}
                </span>
                <span className="text-[12.5px] font-mono font-bold text-[#14171f] tracking-[0.03em] mt-1.5 leading-none tabular-nums">
                  {formatTime(liveTime)}
                </span>
              </div>

              {/* Center: Officer Signature + 3D MTC Gold Wax Seal + Tilted "Pass Activated!" Sticker */}
              <div className="relative flex flex-col items-center justify-end shrink-0 w-[132px] h-[64px]">
                {/* Handwritten signature above seal */}
                <div className="absolute -top-[42px] left-1 z-0 pointer-events-none">
                  <OfficerSignatureSvg />
                </div>

                {/* 3D Molten Gold MTC Wax Seal peeking right behind the tilted blue sticker */}
                <button
                  type="button"
                  onClick={handleSealTap}
                  title="Tap MTC Seal to verify pass authenticity"
                  className={`absolute -top-[28px] left-1/2 -translate-x-1/2 z-10 cursor-pointer transition-transform duration-150 outline-none ${
                    sealPressed ? 'scale-90' : 'hover:scale-105 active:scale-95'
                  }`}
                >
                  <WaxSealMtcSvg shimmerX={tilt.gx - 2} shimmerY={tilt.gy - 4} />
                </button>

                {/* Exact tilted royal-blue "Pass Activated!" sticker with giant green "1" */}
                <button
                  type="button"
                  id="activation-pill-badge"
                  onClick={() => setIsQrZoomed(true)}
                  title="Tap to open live pass verifier"
                  className="relative z-20 -rotate-[4deg] -mb-0.5 cursor-pointer hover:scale-[1.04] active:scale-95 transition-transform outline-none"
                >
                  <PassActivatedStickerSvg isActive={validityInfo.isActive} />
                </button>
              </div>

              {/* Right: Real Offline Scannable Vector QR Code */}
              <button
                type="button"
                id="validation-matrix-badge"
                onClick={() => setIsQrZoomed(true)}
                title="Tap to open scannable QR verifier"
                className="bg-[#f3ecd8] rounded-[16px] p-1.5 shadow-[0_4px_12px_rgba(74,52,0,0.18)] border border-white/60 w-[62px] h-[62px] flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 transition-transform cursor-pointer overflow-hidden"
              >
                <QRCodeSVG
                  value={qrPayload}
                  size={50}
                  level="M"
                  bgColor="#f3ecd8"
                  fgColor="#171717"
                  className="w-full h-full"
                />
              </button>
            </div>

            {/* Bottom Center: Terms & Conditions link */}
            <button
              type="button"
              onClick={() => setShowTermsModal(true)}
              className="mt-1.5 text-[10.5px] font-bold text-[#3f2c04] underline underline-offset-2 hover:text-[#1f1500] cursor-pointer active:scale-95 transition-transform"
            >
              Terms &amp; Conditions
            </button>
          </div>
        </div>
      </div>

      {/* Renew Button (matching official layout right below card) */}
      <button
        type="button"
        onClick={onRenewClick}
        className="w-full max-w-[388px] mt-5 bg-[#242424] hover:bg-[#333333] active:bg-[#111111] text-white font-semibold text-base py-3.5 px-6 rounded-2xl text-center shadow-lg active:scale-[0.98] transition-all border border-neutral-800 cursor-pointer"
        id="renew-pass-button"
      >
        Renew
      </button>

      {/* Official MTC Guidelines Notice directly below Renew */}
      <p
        className="text-xs font-semibold text-white/95 text-center max-w-[320px] leading-relaxed mt-4 mb-2 px-2"
        id="official-mtc-broadcast"
      >
        {validityInfo.isActive
          ? '*MTC Guidelines - Pass Users do not have to enter OTP to validate.'
          : '*Pass Expired - Tap Renew above to activate your monthly pass.'}
      </p>

      {/* Hidden file input for direct device selfie uploads */}
      <input
        id="pass-direct-file-input"
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && onPhotoUpload) {
            const reader = new FileReader();
            reader.onload = (event) => {
              if (event.target?.result) {
                onPhotoUpload(event.target.result as string);
              }
            };
            reader.readAsDataURL(file);
          }
          e.target.value = '';
        }}
      />

      {/* === FULL-SCREEN OFFICIAL PASS VERIFIER & QR MODAL === */}
      <AnimatePresence>
        {isQrZoomed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsQrZoomed(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/82 backdrop-blur-xl cursor-pointer"
          >
            <motion.div
              initial={{ scale: 0.92, y: 18 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 18 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative bg-white text-slate-900 rounded-[28px] p-5 max-w-[348px] w-full shadow-2xl flex flex-col items-center cursor-default"
            >
              {/* Header */}
              <div className="w-full flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <BadgeCheck
                    className={`w-5 h-5 ${
                      validityInfo.isActive ? 'text-[#0052cc]' : 'text-amber-600'
                    }`}
                  />
                  <span className="text-[14px] font-bold text-[#111c38]">
                    MTC Pass Verifier
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsQrZoomed(false)}
                  aria-label="Close verifier"
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Scannable Offline Vector QR Code with center miniature MTC badge */}
              <div className="relative bg-[#fbfaf6] p-4 rounded-2xl border border-slate-200 w-[236px] h-[236px] flex items-center justify-center">
                <QRCodeSVG
                  value={qrPayload}
                  size={202}
                  level="H"
                  bgColor="#fbfaf6"
                  fgColor="#111827"
                />
                <div
                  aria-hidden="true"
                  className="absolute w-11 h-11 rounded-xl bg-white shadow-sm border border-amber-200 flex items-center justify-center"
                >
                  <span className="text-[11px] font-black text-[#8c6603] tracking-tight">MTC</span>
                </div>
              </div>

              {/* Validity Summary Banner */}
              <div
                className={`w-full mt-4 rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs ${
                  validityInfo.isActive
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <CalendarClock className="w-4 h-4 shrink-0" />
                  {validityInfo.isActive ? 'Pass Active' : 'Pass Expired'}
                </span>
                <span className="font-mono font-bold tabular-nums">
                  {validityInfo.daysLeft !== null
                    ? validityInfo.isActive
                      ? `${validityInfo.daysLeft} day${validityInfo.daysLeft === 1 ? '' : 's'} left`
                      : 'Renew needed'
                    : 'Verified'}
                </span>
              </div>

              {/* Pass Details */}
              <div className="w-full mt-4 space-y-2 text-xs border-t border-slate-100 pt-3.5">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Pass Number</span>
                  <button
                    type="button"
                    onClick={handleCopyPassNo}
                    className="inline-flex items-center gap-1.5 text-slate-900 font-bold font-mono tabular-nums cursor-pointer hover:text-[#0052cc]"
                  >
                    <span>{pass.passNo}</span>
                    {copiedId ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </button>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Pass Holder</span>
                  <span className="text-slate-900 font-bold truncate max-w-[180px]">
                    {pass.name}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Pass Type</span>
                  <span className="text-[#0052cc] font-bold">
                    {pass.type} Monthly · ₹{pass.amount}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Valid Till</span>
                  <span className="text-slate-900 font-bold font-mono tabular-nums">
                    {pass.validTo}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Checked At</span>
                  <span className="text-slate-700 font-mono tabular-nums">
                    {formatClockDate(liveTime)} · {formatTime(liveTime)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsQrZoomed(false)}
                className="mt-5 w-full h-[46px] bg-[#111c38] hover:bg-[#1a2d58] text-white font-bold text-sm rounded-2xl transition-colors cursor-pointer active:scale-[0.98]"
              >
                Close Verifier
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* === TERMS & CONDITIONS MODAL (replaces window.alert) === */}
      <AnimatePresence>
        {showTermsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowTermsModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/78 backdrop-blur-md cursor-pointer"
          >
            <motion.div
              initial={{ scale: 0.92, y: 14 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 14 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[336px] bg-white text-slate-900 rounded-[26px] p-5 shadow-2xl cursor-default space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#111c38]">
                  <FileText className="w-5 h-5 text-[#8c6603]" />
                  <h3 className="text-base font-extrabold">Terms &amp; Conditions</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTermsModal(false)}
                  aria-label="Close terms"
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="space-y-2.5 text-xs text-slate-600 leading-relaxed list-decimal pl-4">
                <li>This MTC monthly pass is strictly non-transferable and tied to the pass holder photo.</li>
                <li>Present the active live pass clock, 3D MTC seal, and scannable QR on conductor request.</li>
                <li>Valid within Metropolitan Transport Corporation (Chennai) limits until the printed Valid Till date.</li>
                <li>Carry a valid Government-issued photo ID when requested during inspection.</li>
              </ol>

              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="w-full h-[44px] rounded-xl bg-[#111c38] hover:bg-[#1a2d58] text-white font-bold text-sm cursor-pointer active:scale-[0.98] transition-transform"
              >
                Understood
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* === ZOOMED SELFIE PREVIEW MODAL === */}
      <AnimatePresence>
        {isPhotoZoomed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsPhotoZoomed(false)}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center p-5 bg-slate-950/85 backdrop-blur-xl cursor-pointer"
          >
            <motion.div
              initial={{ scale: 0.72, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: 'spring', damping: 24, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex flex-col items-center w-full max-w-[320px] gap-4"
            >
              <button
                type="button"
                onClick={() => setIsPhotoZoomed(false)}
                aria-label="Close zoomed photo"
                className="self-end w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPhotoZoomed(false);
                  setShowChangePhotoPrompt(true);
                }}
                className="relative w-[276px] h-[320px] rounded-[28px] overflow-hidden border-[4px] border-[#ecd695] bg-slate-900 shadow-2xl cursor-pointer active:scale-[0.98] transition-transform"
                title="Tap again to change selfie photo"
              >
                {pass.photoUrl ? (
                  <img
                    src={pass.photoUrl}
                    alt={pass.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center text-slate-400">
                    <svg
                      viewBox="0 0 24 24"
                      className="w-28 h-28 stroke-slate-300 fill-slate-200/60 stroke-[1.2]"
                    >
                      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5-4-8-4z" />
                    </svg>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      No Selfie Added
                    </span>
                  </div>
                )}
              </button>

              <div className="text-center space-y-1">
                <p className="text-base font-bold text-white tracking-tight">{pass.name}</p>
                <p className="text-xs font-mono text-amber-300/90 tabular-nums">
                  PASS NO: {pass.passNo}
                </p>
                <p className="text-[11px] font-medium text-slate-300 pt-1">
                  Tap the photo again to change your selfie
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* === CHANGE SELFIE CONFIRMATION MODAL === */}
      <AnimatePresence>
        {showChangePhotoPrompt && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowChangePhotoPrompt(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-950/75 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 12, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 340 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[320px] bg-white text-slate-900 rounded-[28px] p-6 shadow-2xl border border-slate-100 text-center space-y-4"
            >
              <div className="w-12 h-12 mx-auto rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
                <Camera className="w-6 h-6" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-lg font-extrabold text-[#111c38]">Change Selfie Photo?</h3>
                <p className="text-xs font-medium text-slate-500 leading-relaxed">
                  Do you want to choose or take a new selfie photo for your MTC Pass?
                </p>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowChangePhotoPrompt(false)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowChangePhotoPrompt(false);
                    document.getElementById('pass-direct-file-input')?.click();
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#0052cc] hover:bg-[#0041a3] text-white font-bold text-sm shadow-md transition-colors cursor-pointer"
                >
                  Change Photo
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
