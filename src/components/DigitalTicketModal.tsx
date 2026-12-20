import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { X, Copy, Check, Bus, Info, User } from 'lucide-react';
import { Bus3DIcon } from './TransitIllustrations';
import { TicketItem } from './TicketSimulator';

interface DigitalTicketModalProps {
  ticket: TicketItem;
  onClose: () => void;
}

/** Holographic Chennai One circular seal matching the top-right corner of the official ticket */
const HolographicMtcSeal = () => (
  <svg viewBox="0 0 110 110" className="w-[96px] h-[96px] select-none pointer-events-none" aria-hidden="true">
    <defs>
      <linearGradient id="holoRing" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#6ee7b7" stopOpacity="0.6" />
        <stop offset="35%" stopColor="#38bdf8" stopOpacity="0.6" />
        <stop offset="65%" stopColor="#a78bfa" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#f9a8d4" stopOpacity="0.55" />
      </linearGradient>
      <path id="sealTopArc" d="M 16,55 A 39,39 0 1,1 94,55" />
      <path id="sealBottomArc" d="M 94,55 A 39,39 0 1,1 16,55" />
    </defs>
    <circle cx="55" cy="55" r="50" fill="none" stroke="url(#holoRing)" strokeWidth="2.5" opacity="0.7" />
    <circle cx="55" cy="55" r="46" fill="url(#holoRing)" opacity="0.18" />
    <circle cx="55" cy="55" r="32" fill="none" stroke="url(#holoRing)" strokeWidth="6" opacity="0.45" />
    <text fontSize="6.8" fontWeight="700" fill="#64748b" opacity="0.72" letterSpacing="0.8">
      <textPath href="#sealTopArc" startOffset="50%" textAnchor="middle">
        METRO TRANSPORT TICKET
      </textPath>
    </text>
    <text fontSize="6.5" fontWeight="700" fill="#64748b" opacity="0.7" fontFamily="'Noto Sans Tamil', sans-serif">
      <textPath href="#sealBottomArc" startOffset="50%" textAnchor="middle">
        மாநகர போக்குவரத்து
      </textPath>
    </text>
    {/* Stylized translucent "1" emblem */}
    <path
      d="M55 34 A21 21 0 1 0 70 70"
      fill="none"
      stroke="url(#holoRing)"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <path
      d="M56 44 L56 66 M49 49 L56 44"
      fill="none"
      stroke="#64748b"
      strokeWidth="4.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.55"
    />
  </svg>
);

/** Fallback offline QR SVG matrix */
const FallbackQrSvg = () => (
  <svg viewBox="0 0 100 100" className="w-full h-full fill-slate-900" aria-hidden="true">
    <rect x="0" y="0" width="28" height="28" />
    <rect x="4" y="4" width="20" height="20" fill="#ffffff" />
    <rect x="8" y="8" width="12" height="12" />
    <rect x="72" y="0" width="28" height="28" />
    <rect x="76" y="4" width="20" height="20" fill="#ffffff" />
    <rect x="80" y="8" width="12" height="12" />
    <rect x="0" y="72" width="28" height="28" />
    <rect x="4" y="76" width="20" height="20" fill="#ffffff" />
    <rect x="8" y="80" width="12" height="12" />
    <rect x="36" y="4" width="6" height="6" />
    <rect x="48" y="8" width="8" height="6" />
    <rect x="60" y="4" width="6" height="10" />
    <rect x="36" y="18" width="10" height="6" />
    <rect x="52" y="20" width="8" height="8" />
    <rect x="4" y="36" width="8" height="6" />
    <rect x="18" y="38" width="8" height="8" />
    <rect x="34" y="36" width="10" height="10" />
    <rect x="56" y="36" width="10" height="8" />
    <rect x="72" y="38" width="10" height="6" />
    <rect x="88" y="36" width="8" height="12" />
    <rect x="6" y="52" width="12" height="8" />
    <rect x="24" y="54" width="8" height="10" />
    <rect x="70" y="54" width="8" height="10" />
    <rect x="86" y="56" width="10" height="8" />
    <rect x="38" y="72" width="8" height="12" />
    <rect x="54" y="70" width="10" height="8" />
    <rect x="72" y="72" width="12" height="8" />
    <rect x="90" y="72" width="6" height="14" />
    <rect x="42" y="90" width="14" height="6" />
    <rect x="64" y="88" width="12" height="8" />
    <rect x="82" y="90" width="14" height="6" />
  </svg>
);

export default function DigitalTicketModal({ ticket, onClose }: DigitalTicketModalProps) {
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    if (ticket.status === 'Expired') return 0;
    const expiry = ticket.expiresAt || Date.now() + (5 * 3600 + 45 * 60 + 3) * 1000;
    return Math.max(0, expiry - Date.now());
  });
  const [copied, setCopied] = useState(false);
  const [qrFailed, setQrFailed] = useState(false);

  const isExpired = ticket.status === 'Expired' || remainingMs <= 0;

  useEffect(() => {
    if (ticket.status === 'Expired') return;
    const expiry = ticket.expiresAt || Date.now() + (5 * 3600 + 45 * 60 + 3) * 1000;
    const timer = setInterval(() => {
      setRemainingMs(Math.max(0, expiry - Date.now()));
    }, 1000);
    return () => clearInterval(timer);
  }, [ticket.expiresAt, ticket.status]);

  const formatCountdown = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return [hrs, mins, secs].map((n) => n.toString().padStart(2, '0')).join(':');
  };

  const displayId = ticket.ticketCodeId || ticket.id.replace(/\D/g, '').slice(-8) || '20382491';
  const fleetId = ticket.busCode || 'J2111';
  const routeNumber = ticket.routeNumber || ticket.category.replace(/^BUS\s*/i, '') || '37';
  const tier = ticket.tier || 'Delux';
  const passengers = ticket.passengers || 1;

  const qrPayload = encodeURIComponent(
    `MTC-TICKET|ID:${displayId}|FLEET:${fleetId}|ROUTE:${routeNumber}|FROM:${ticket.source}|TO:${ticket.destination}|FARE:₹${ticket.price}|PAX:${passengers}|DATE:${ticket.date} ${ticket.time}`
  );

  const handleCopyId = () => {
    navigator.clipboard?.writeText(displayId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const sideText = Array.from({ length: 6 });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 bg-slate-900/55 backdrop-blur-[2px] flex flex-col justify-end select-none font-sans"
    >
      {/* White rounded ticket sheet with subtle top center notch */}
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="relative bg-white w-full h-[94%] rounded-t-[32px] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Top subtle center V-notch decoration matching the ticket screenshot */}
        <div
          aria-hidden="true"
          className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-3 bg-slate-900/55 rounded-b-full z-20"
        />

        {/* Repeating vertical "BUS TICKET" watermark strips along left & right edges */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-[#f8fafc] border-r border-slate-100 flex flex-col justify-around items-center overflow-hidden z-10"
        >
          {sideText.map((_, i) => (
            <span
              key={`l-${i}`}
              className="text-[9px] font-mono font-semibold tracking-[0.22em] text-slate-300 rotate-90 whitespace-nowrap"
            >
              BUS TICKET
            </span>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-[#f8fafc] border-l border-slate-100 flex flex-col justify-around items-center overflow-hidden z-10"
        >
          {sideText.map((_, i) => (
            <span
              key={`r-${i}`}
              className="text-[9px] font-mono font-semibold tracking-[0.22em] text-slate-300 rotate-90 whitespace-nowrap"
            >
              BUS TICKET
            </span>
          ))}
        </div>

        {/* Scrollable Ticket Body */}
        <div className="relative flex-1 overflow-y-auto no-scrollbar px-9 pt-5 pb-8 flex flex-col items-center">
          {/* Close button top-left */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ticket"
            className="absolute top-4 left-9 w-9 h-9 rounded-full bg-[#e8eaed] hover:bg-slate-300 text-slate-700 flex items-center justify-center transition-colors cursor-pointer z-30"
          >
            <X className="w-4.5 h-4.5 stroke-[2.4]" />
          </button>

          {/* Overlapping holographic circular MTC seal top-right */}
          <div className="absolute -top-1 right-4 z-20">
            <HolographicMtcSeal />
          </div>

          {/* MTC CHENNAI Header */}
          <div className="text-center mt-2 space-y-0.5 z-10">
            <p className="font-mono text-[13px] font-medium tracking-[0.06em] text-slate-600 uppercase">
              MTC CHENNAI
            </p>
            <p
              className="text-[13px] font-bold text-slate-800 leading-snug"
              style={{ fontFamily: "'Noto Sans Tamil', system-ui, sans-serif" }}
            >
              மா. போ. க. (சென்னை)
            </p>
            <p
              className="text-[12.5px] font-semibold text-slate-700 leading-snug"
              style={{ fontFamily: "'Noto Sans Tamil', system-ui, sans-serif" }}
            >
              மின்னணு பயணச்சீட்டு
            </p>
          </div>

          {/* Metadata row: Date | X1 | ID with copy icon */}
          <div className="flex items-center justify-center gap-2.5 mt-3 text-[12px] font-mono font-semibold text-slate-600 z-10 flex-wrap">
            <span>{ticket.date}</span>
            <span className="text-slate-300">|</span>
            <span className="inline-flex items-center gap-0.5">
              <User className="w-3 h-3 fill-current" /> X{passengers}
            </span>
            <span className="text-slate-300">|</span>
            <button
              type="button"
              onClick={handleCopyId}
              className="inline-flex items-center gap-1 text-slate-700 hover:text-[#0069e8] cursor-pointer"
              title="Copy ticket ID"
            >
              <span>ID: {displayId.slice(0, 6)}...</span>
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-500" />
              )}
            </button>
          </div>

          {/* Mint-green Live Countdown Box */}
          <div
            className={`w-full rounded-[20px] px-4 py-3.5 mt-4 text-center ${
              isExpired ? 'bg-slate-100' : 'bg-[#e6f3ea]'
            }`}
          >
            <p
              className={`text-[12.5px] font-semibold ${
                isExpired ? 'text-slate-500' : 'text-[#2d7a4f]'
              }`}
            >
              {isExpired ? 'Ticket validity ended' : 'Ticket is valid for'}
            </p>
            <p
              className={`text-[30px] font-mono font-semibold tracking-[0.12em] mt-1 leading-none ${
                isExpired ? 'text-slate-500' : 'text-[#316846]'
              }`}
            >
              {isExpired ? '00:00:00' : formatCountdown(remainingMs)}
            </p>
          </div>

          {/* High-res QR Code with center Chennai One "1" emblem */}
          <div className="relative w-[200px] h-[200px] my-5 flex items-center justify-center shrink-0">
            {qrFailed ? (
              <FallbackQrSvg />
            ) : (
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=0&data=${qrPayload}`}
                alt="MTC Ticket QR Code"
                onError={() => setQrFailed(true)}
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            )}
            {/* Center crisp white rounded badge with stylized "1" */}
            <div
              aria-hidden="true"
              className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center absolute"
            >
              <svg viewBox="0 0 40 40" className="w-7 h-7" fill="none">
                <path
                  d="M20 6 A14 14 0 1 0 30 30"
                  stroke="#94a3b8"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <path
                  d="M21 13 L21 27 M16 17 L21 13"
                  stroke="#64748b"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          {/* Route, Tier, Fare + 3D white bus peeking right */}
          <div className="w-full flex items-end justify-between gap-2 relative pt-1">
            <div className="space-y-1.5 z-10">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-[10px] bg-[#fef6d6] text-slate-900 flex items-center justify-center shadow-2xs">
                  <Bus className="w-4.5 h-4.5" />
                </span>
                <span className="text-[19px] font-bold text-slate-900 font-sans leading-none">
                  {routeNumber}
                </span>
                <span className="text-slate-300 font-light text-lg leading-none">|</span>
                <span className="font-mono text-[15px] text-slate-500 tracking-wide leading-none">
                  {tier}
                </span>
              </div>

              <div className="flex items-baseline gap-0.5 text-slate-900 pt-1">
                <span className="text-[16px] font-medium">₹</span>
                <span className="text-[32px] font-bold tracking-tight leading-none font-mono">
                  {ticket.price}
                </span>
              </div>
            </div>

            <div className="-mr-10 -mb-2 shrink-0">
              <Bus3DIcon className="w-[140px] h-[94px]" />
            </div>
          </div>

          {/* Iconic Bright Blue Activated Ticket Fleet ID Card */}
          <div
            className={`w-full rounded-[20px] px-4 py-4 mt-2 relative overflow-hidden text-white shadow-md ${
              isExpired ? 'bg-slate-500' : 'bg-[#0069e8]'
            }`}
          >
            {/* Big Golden Chennai One "1" curve peeking on the right */}
            <svg
              viewBox="0 0 110 110"
              className="absolute -right-5 -bottom-4 w-[112px] h-[112px] pointer-events-none"
              aria-hidden="true"
            >
              <path
                d="M66 10 A46 46 0 1 0 98 90"
                fill="none"
                stroke="#fcd34d"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d="M69 34 L69 86 M52 46 L69 34"
                fill="none"
                stroke="#fcd34d"
                strokeWidth="12"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <div className="relative z-10 space-y-1.5">
              <div className="flex items-center gap-2 text-[14.5px] font-bold">
                <span className="w-4.5 h-4.5 rounded-[5px] bg-white text-[#0069e8] flex items-center justify-center">
                  <Check className="w-3.5 h-3.5 stroke-[3.5]" />
                </span>
                <span>{isExpired ? 'Expired Ticket' : 'Activated Ticket'}</span>
              </div>
              <p className="font-mono text-[32px] font-bold tracking-[0.14em] leading-none pt-1">
                {fleetId}
              </p>
            </div>
          </div>

          {/* Disclaimer */}
          <div className="w-full flex items-center gap-2 mt-3 text-[12px] font-semibold text-slate-500">
            <Info className="w-4 h-4 text-slate-400 shrink-0" />
            <span>Ticket valid only on above fleet Id</span>
          </div>

          {/* Source & Destination Details below */}
          <div className="w-full mt-5 pt-4 border-t border-dashed border-slate-200 space-y-3 text-left">
            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Source
              </span>
              <span className="text-sm font-bold text-slate-900">{ticket.source}</span>
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Destination
              </span>
              <span className="text-sm font-bold text-slate-900">{ticket.destination}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-500 pt-1">
              <span>Booked: {ticket.date} • {ticket.time}</span>
              <span className="font-mono font-bold text-slate-700">₹{ticket.price}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full mt-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>

        {/* Bottom Gesture Bar */}
        <div
          aria-hidden="true"
          className="mx-auto my-2 w-[104px] h-[4px] rounded-full bg-slate-800/80 shrink-0"
        />
      </motion.div>
    </motion.div>
  );
}
