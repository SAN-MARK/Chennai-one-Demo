import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Bus,
  CalendarCheck2,
  ChevronDown,
  Clock,
  CreditCard,
  Upload,
  User,
  Wallet,
  X,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { MtcPass } from '../types';

export type BuyPassStep = 'explore' | 'select-tier' | 'select-date' | 'upload-photo';

interface BuyPassFlowProps {
  initialStep?: 'explore' | 'select-tier';
  currentPass: MtcPass;
  walletBalance: number;
  onTopUpWallet: (amount: number) => void;
  onStepChange?: (step: BuyPassStep) => void;
  onCompletePurchase: (payload: {
    tier: 1000 | 2000;
    name: string;
    validFrom: string;
    validTo: string;
    photoUrl: string;
  }) => void;
  onClose: () => void;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoLocal(iso: string): Date {
  const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

/** Compute 1-month pass end date (same day next month - 1 day, matching 26-Nov -> 25-Dec) */
function computeMonthlyEndDate(startDate: Date): Date {
  const end = new Date(startDate.getFullYear(), startDate.getMonth() + 1, startDate.getDate());
  end.setDate(end.getDate() - 1);
  return end;
}

function formatDisplayDashDate(date: Date): string {
  const d = date.getDate();
  const m = MONTH_SHORT[date.getMonth()];
  const y = date.getFullYear();
  return `${d} - ${m} - ${y}`;
}

function formatShortTabDate(date: Date): string {
  const d = date.getDate();
  const m = MONTH_SHORT[date.getMonth()].toLowerCase();
  return `${d} ${m}`;
}

function formatSlashDate(date: Date): string {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

/** Miniature Gold or Silver MTC Card Thumbnail used in Tier Selection & Date Sheet */
const MiniPassThumb = ({
  variant,
  className = 'w-14 h-[74px]',
  sealSize = 'w-7 h-7 text-[8px]',
}: {
  variant: 'gold' | 'silver';
  className?: string;
  sealSize?: string;
}) => {
  const isSilver = variant === 'silver';
  return (
    <div
      className={`${className} rounded-[10px] relative overflow-hidden flex items-center justify-center shrink-0 shadow-md border ${
        isSilver ? 'border-slate-300' : 'border-amber-300'
      }`}
      style={{
        background: isSilver
          ? 'linear-gradient(145deg, #f1f5f9 0%, #cbd5e1 36%, #94a3b8 68%, #e2e8f0 100%)'
          : 'linear-gradient(145deg, #fff5be 0%, #e5c45e 36%, #b88a1c 70%, #f4dc82 100%)',
      }}
    >
      {/* Subtle diagonal foil gloss */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-40 pointer-events-none"
        style={{
          background:
            'linear-gradient(125deg, rgba(255,255,255,0.65) 0%, transparent 45%, rgba(255,255,255,0.2) 100%)',
        }}
      />
      {/* Top tiny pass lines */}
      <div className="absolute top-1.5 inset-x-2 flex justify-between opacity-35">
        <span className={`w-1.5 h-1.5 rounded-full ${isSilver ? 'bg-slate-600' : 'bg-amber-900'}`} />
        <span className={`w-4 h-1 rounded-full ${isSilver ? 'bg-slate-600' : 'bg-amber-900'}`} />
      </div>
      {/* Center embossed MTC seal */}
      <div
        className={`${sealSize} rounded-full flex items-center justify-center font-black tracking-tight shadow-inner border ${
          isSilver
            ? 'bg-gradient-to-br from-white via-slate-200 to-slate-400 border-slate-500/60 text-slate-700'
            : 'bg-gradient-to-br from-[#fff5ba] via-[#d7a828] to-[#875e06] border-amber-900/40 text-[#3e2900]'
        }`}
      >
        MTC
      </div>
    </div>
  );
};

/** Hero artwork for Step 1: Tilted Gold Pass + 3D-style City Bus + Sparkles */
const ExploreHeroIllustration = () => (
  <div className="relative w-full h-[176px] flex items-center justify-center overflow-hidden select-none">
    {/* Subtle dotted orbit halo */}
    <svg
      viewBox="0 0 320 176"
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    >
      <circle
        cx="160"
        cy="96"
        r="74"
        fill="none"
        stroke="#e2e8f0"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      <circle
        cx="160"
        cy="96"
        r="104"
        fill="none"
        stroke="#f1f5f9"
        strokeWidth="1"
        strokeDasharray="3 5"
      />
      {/* Purple accent orb */}
      <circle cx="242" cy="128" r="10" fill="#8b5cf6" opacity="0.82" />
      <circle cx="62" cy="48" r="3" fill="#6366f1" opacity="0.65" />
      {/* Gold four-point sparkles */}
      <path d="M244 42 L247 50 L255 53 L247 56 L244 64 L241 56 L233 53 L241 50 Z" fill="#facc15" />
      <path d="M96 76 L98.5 82.5 L105 85 L98.5 87.5 L96 94 L93.5 87.5 L87 85 L93.5 82.5 Z" fill="#facc15" />
    </svg>

    {/* Tilted Gold Pass Card */}
    <div
      className="relative -mt-6 ml-6 w-[132px] h-[120px] rounded-[18px] shadow-[0_14px_28px_rgba(146,104,14,0.28)] border border-[#f8e79f] flex items-center justify-center rotate-[-12deg]"
      style={{
        background: 'linear-gradient(150deg, #e8cb6b 0%, #bf962e 45%, #8b6813 100%)',
      }}
    >
      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#fff3b0] via-[#d3a42a] to-[#7d5809] border border-[#f5dd7c]/70 shadow-md flex items-center justify-center">
        <span className="text-[10px] font-black text-[#3d2900] tracking-tight">MTC</span>
      </div>
    </div>

    {/* Clean 3D-style White MTC City Bus overlapping bottom-left of pass */}
    <svg
      viewBox="0 0 150 82"
      className="absolute left-[54px] bottom-[22px] w-[124px] h-[68px] drop-shadow-[0_10px_14px_rgba(15,23,42,0.18)]"
      aria-hidden="true"
    >
      <g transform="rotate(9 75 41)">
        {/* Bus chassis */}
        <rect x="10" y="14" width="124" height="44" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
        {/* Roof edge */}
        <path d="M18 14 H126 L132 22 H12 Z" fill="#e2e8f0" />
        {/* Dark tinted passenger windows */}
        <rect x="18" y="22" width="22" height="17" rx="3" fill="#1e293b" />
        <rect x="44" y="22" width="22" height="17" rx="3" fill="#1e293b" />
        <rect x="70" y="22" width="22" height="17" rx="3" fill="#1e293b" />
        <rect x="96" y="22" width="28" height="22" rx="4" fill="#0f172a" />
        {/* Subtle side stripe */}
        <line x1="14" y1="45" x2="92" y2="45" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
        {/* Wheels */}
        <circle cx="38" cy="58" r="9.5" fill="#1e293b" />
        <circle cx="38" cy="58" r="4.5" fill="#cbd5e1" />
        <circle cx="106" cy="58" r="9.5" fill="#1e293b" />
        <circle cx="106" cy="58" r="4.5" fill="#cbd5e1" />
      </g>
    </svg>
  </div>
);

export default function BuyPassFlow({
  initialStep = 'explore',
  currentPass,
  walletBalance,
  onTopUpWallet,
  onStepChange,
  onCompletePurchase,
  onClose,
}: BuyPassFlowProps) {
  const [step, setStep] = useState<BuyPassStep>(initialStep);

  React.useEffect(() => {
    onStepChange?.(step);
  }, [step, onStepChange]);
  const [selectedTier, setSelectedTier] = useState<1000 | 2000>(
    currentPass.type === 'Diamond' || currentPass.amount === 2000 ? 2000 : 1000
  );

  // Date state for Step 3
  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const tomorrowIso = useMemo(() => {
    const t = new Date();
    t.setDate(t.getDate() + 1);
    return toIsoDate(t);
  }, []);

  const [dateMode, setDateMode] = useState<'custom' | 'today'>('today');
  const [customStartIso, setCustomStartIso] = useState<string>(tomorrowIso);
  const [holderName, setHolderName] = useState<string>(currentPass.name || 'Sanjeev M');

  // Photo upload state for Step 4 (strictly file upload, no camera capture)
  const [photoUrl, setPhotoUrl] = useState<string>(currentPass.photoUrl || '');
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeStartDate = useMemo(
    () => (dateMode === 'today' ? parseIsoLocal(todayIso) : parseIsoLocal(customStartIso)),
    [dateMode, todayIso, customStartIso]
  );

  const computedEndDate = useMemo(
    () => computeMonthlyEndDate(activeStartDate),
    [activeStartDate]
  );

  const customTabLabel = useMemo(
    () => `Valid from ${formatShortTabDate(parseIsoLocal(customStartIso))}`,
    [customStartIso]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose a valid image file (JPG, PNG, or WEBP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setPhotoUrl(event.target.result as string);
        setPhotoError(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleConfirmAndPay = () => {
    if (!photoUrl) {
      setPhotoError('Please upload a clear selfie photo before paying.');
      fileInputRef.current?.click();
      return;
    }
    if (walletBalance < selectedTier) {
      setWalletError(
        `Wallet balance ₹${walletBalance} is lower than ₹${selectedTier}. Quick top-up below to continue.`
      );
      return;
    }
    setWalletError(null);
    onCompletePurchase({
      tier: selectedTier,
      name: holderName.trim() || currentPass.name || 'Commuter',
      validFrom: formatSlashDate(activeStartDate),
      validTo: formatSlashDate(computedEndDate),
      photoUrl,
    });
  };

  const isSheetBackdropStep = step === 'select-tier' || step === 'select-date';

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col bg-[#f4f5f7] text-slate-900 overflow-hidden"
      id="buy-pass-flow-container"
    >
      {/* === STEP 1: EXPLORE CITY WITH PASSES (also visible behind Steps 2 & 3 sheets) === */}
      <div className="flex flex-col h-full px-5 pt-5 pb-28 overflow-y-auto no-scrollbar">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-4 shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to Active Passes"
            className="w-9 h-9 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 flex items-center justify-center shadow-xs cursor-pointer active:scale-95 transition-transform"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-[19px] font-display font-extrabold text-slate-900 tracking-tight text-center flex-1">
            Explore City with Passes
          </h1>
          <div className="w-9 shrink-0" />
        </div>

        {/* Hero Bus Pass Card */}
        <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-[0_6px_24px_rgba(15,23,42,0.05)] p-5 flex flex-col items-center text-center">
          <ExploreHeroIllustration />

          {/* Yellow bus icon pill */}
          <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200/70 flex items-center justify-center text-slate-800 mt-1">
            <Bus className="w-5 h-5" />
          </div>

          <h2 className="text-[22px] font-display font-extrabold text-slate-900 mt-3 tracking-tight">
            Bus Pass
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed max-w-[260px] mt-1.5 font-medium">
            Unlimited bus travel for one full month starting from just ₹1000
          </p>

          <button
            type="button"
            id="explore-buy-now-btn"
            onClick={() => setStep('select-tier')}
            className="w-full mt-5 py-3.5 px-5 rounded-2xl bg-[#0066FF] hover:bg-[#0052CC] active:scale-[0.98] text-white font-bold text-sm shadow-[0_8px_20px_rgba(0,102,255,0.28)] flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            <span>Buy Now</span>
          </button>
        </div>

        {/* Other Passes Section */}
        <div className="mt-6 space-y-3">
          <h3 className="text-sm font-bold text-slate-500 px-1">Other Passes</h3>

          <div className="relative bg-white rounded-[24px] border border-slate-200/80 shadow-[0_4px_16px_rgba(15,23,42,0.04)] p-5 flex items-center justify-between overflow-hidden">
            <div className="space-y-2.5 z-10">
              <h4 className="text-lg font-extrabold text-slate-900">Metro Pass</h4>
              <span className="inline-flex items-center gap-1.5 bg-[#FEF3C7] text-[#92400E] px-2.5 py-1 rounded-lg text-[11px] font-bold">
                <Clock className="w-3.5 h-3.5" />
                Coming Soon!!
              </span>
            </div>

            {/* Minimal CMRL-inspired metro train front SVG */}
            <svg
              viewBox="0 0 110 88"
              className="w-[96px] h-[76px] -mr-4 -mb-4 shrink-0"
              aria-hidden="true"
            >
              <path
                d="M28 16 C34 8, 52 4, 96 4 L110 4 L110 74 L24 74 C20 52, 22 30, 28 16 Z"
                fill="#f8fafc"
                stroke="#cbd5e1"
                strokeWidth="2"
              />
              <path
                d="M34 22 C38 15, 52 13, 86 13 L94 38 L28 38 Z"
                fill="#1e293b"
              />
              <rect x="34" y="48" width="16" height="7" rx="3" fill="#0ea5e9" opacity="0.85" />
              <line x1="22" y1="74" x2="110" y2="74" stroke="#64748b" strokeWidth="3" />
            </svg>
          </div>
        </div>
      </div>

      {/* === STEPS 2 & 3: BOTTOM SHEETS === */}
      <AnimatePresence>
        {isSheetBackdropStep && (
          <motion.div
            key="sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setStep('explore')}
            className="absolute inset-0 bg-black/55 z-40 flex flex-col justify-end"
          >
            {/* STEP 2: AVAILABLE PASS TYPES SHEET */}
            {step === 'select-tier' && (
              <motion.div
                key="sheet-tier"
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="relative bg-white rounded-t-[28px] px-5 pt-5 pb-7 shadow-2xl space-y-4"
                id="available-pass-types-sheet"
              >
                <div className="flex items-center justify-between">
                  <div className="w-8" />
                  <h3 className="text-sm font-bold text-slate-500">Available Pass Types</h3>
                  <button
                    type="button"
                    onClick={() => setStep('explore')}
                    aria-label="Close pass types"
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3">
                  {/* 1000 Gold Pass Option */}
                  <button
                    type="button"
                    id="tier-option-1000"
                    onClick={() => setSelectedTier(1000)}
                    className={`w-full p-3.5 rounded-2xl flex items-center gap-3.5 text-left transition-all cursor-pointer active:scale-[0.99] ${
                      selectedTier === 1000
                        ? 'border-2 border-[#0066FF] bg-blue-50/25 shadow-sm'
                        : 'border border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <MiniPassThumb variant="gold" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-base font-extrabold text-slate-900 leading-tight">
                            1000 Pass
                          </p>
                          <p className="text-xs font-medium text-slate-500 mt-0.5">
                            Gold Ticket (Monthly)
                          </p>
                        </div>
                        <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                          ₹1000
                        </span>
                      </div>
                      <div className="border-t border-slate-100 my-2" />
                      <p className="text-[11px] font-semibold text-emerald-700">
                        Valid in all non-AC buses
                      </p>
                    </div>
                  </button>

                  {/* 2000 Diamond Pass Option */}
                  <button
                    type="button"
                    id="tier-option-2000"
                    onClick={() => setSelectedTier(2000)}
                    className={`w-full p-3.5 rounded-2xl flex items-center gap-3.5 text-left transition-all cursor-pointer active:scale-[0.99] ${
                      selectedTier === 2000
                        ? 'border-2 border-[#0066FF] bg-blue-50/25 shadow-sm'
                        : 'border border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <MiniPassThumb variant="silver" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-base font-extrabold text-slate-900 leading-tight">
                            2000 Pass
                          </p>
                          <p className="text-xs font-medium text-slate-500 mt-0.5">
                            Diamond Ticket (Monthly)
                          </p>
                        </div>
                        <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                          ₹2000
                        </span>
                      </div>
                      <div className="border-t border-slate-100 my-2" />
                      <p className="text-[11px] font-semibold text-emerald-700">
                        Valid in all buses including AC
                      </p>
                    </div>
                  </button>
                </div>

                <button
                  type="button"
                  id="tier-confirm-btn"
                  onClick={() => setStep('select-date')}
                  className="w-full py-3.5 rounded-2xl bg-[#242424] hover:bg-[#141414] active:scale-[0.98] text-white font-bold text-sm transition-all cursor-pointer shadow-md"
                >
                  Confirm
                </button>
              </motion.div>
            )}

            {/* STEP 3: VALIDITY DATE & PASS HOLDER DATA SHEET */}
            {step === 'select-date' && (
              <motion.div
                key="sheet-date"
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="relative bg-white rounded-t-[28px] px-5 pt-16 pb-7 shadow-2xl space-y-4 mt-14"
                id="pass-validity-date-sheet"
              >
                {/* Peeking Gold or Silver Mini Pass Card overlapping top edge */}
                <div className="absolute -top-12 left-5 flex items-end gap-3">
                  <MiniPassThumb
                    variant={selectedTier === 2000 ? 'silver' : 'gold'}
                    className="w-[74px] h-[98px] shadow-xl"
                    sealSize="w-10 h-10 text-[10px]"
                  />
                </div>

                {/* Top-right back/close controls */}
                <div className="absolute top-3.5 right-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStep('select-tier')}
                    className="text-xs font-bold text-[#0066FF] hover:underline px-2 py-1 cursor-pointer"
                  >
                    Change Plan
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep('explore')}
                    aria-label="Close date sheet"
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Chosen Plan Summary */}
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-slate-500">
                    {selectedTier === 2000 ? 'Diamond Ticket (Monthly)' : 'Gold Ticket (Monthly)'}
                  </p>
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-xl font-extrabold text-slate-900">
                      {selectedTier} Pass
                    </h3>
                    <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                      ₹{selectedTier}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-emerald-700">
                    {selectedTier === 2000
                      ? 'Valid in all buses including AC'
                      : 'Valid in all non-AC buses'}
                  </p>
                </div>

                {/* Commuter Name Data Field */}
                <div className="flex items-center gap-2.5 bg-[#F5F6F8] border border-slate-200 rounded-2xl px-3.5 py-2.5">
                  <User className="w-4 h-4 text-slate-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <label
                      htmlFor="pass-holder-name-input"
                      className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-none"
                    >
                      Pass Holder Name
                    </label>
                    <input
                      id="pass-holder-name-input"
                      type="text"
                      value={holderName}
                      onChange={(e) => setHolderName(e.target.value)}
                      placeholder="Enter passenger full name"
                      className="w-full bg-transparent text-xs font-bold text-slate-900 focus:outline-none mt-1"
                    />
                  </div>
                </div>

                {/* Segmented Toggle: Custom Date vs Valid from today */}
                <div className="bg-[#F3F4F6] p-1 rounded-2xl grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setDateMode('custom')}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold truncate transition-all cursor-pointer ${
                      dateMode === 'custom'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {customTabLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDateMode('today')}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold truncate transition-all cursor-pointer ${
                      dateMode === 'today'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Valid from today
                  </button>
                </div>

                {/* Start Date -> End Date Display + Interactive Calendar Picker */}
                <div className="space-y-2">
                  <div className="border border-slate-200 rounded-2xl px-3.5 py-3 flex items-center justify-between gap-2 bg-white">
                    <div className="relative flex items-center gap-1.5 cursor-pointer group">
                      <span className="text-sm font-bold text-slate-900 tabular-nums">
                        {formatDisplayDashDate(activeStartDate)}
                      </span>
                      <ChevronDown className="w-4 h-4 text-slate-500 group-hover:text-[#0066FF]" />
                      <input
                        type="date"
                        aria-label="Choose pass start date"
                        value={dateMode === 'today' ? todayIso : customStartIso}
                        min={todayIso}
                        onChange={(e) => {
                          if (!e.target.value) return;
                          setCustomStartIso(e.target.value);
                          setDateMode(e.target.value === todayIso ? 'today' : 'custom');
                        }}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                    </div>

                    <span className="text-xs font-semibold text-slate-400">to</span>

                    <span className="text-sm font-bold text-slate-400 tabular-nums">
                      {formatDisplayDashDate(computedEndDate)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CalendarCheck2 className="w-3.5 h-3.5" />
                      {dateMode === 'today' ? 'Today' : `Starts ${formatShortTabDate(activeStartDate)}`}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400">
                      Tap start date to pick custom day
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  id="date-confirm-btn"
                  onClick={() => {
                    setPhotoError(null);
                    setWalletError(null);
                    setStep('upload-photo');
                  }}
                  className="w-full py-3.5 rounded-2xl bg-[#0066FF] hover:bg-[#0052CC] active:scale-[0.98] text-white font-bold text-sm shadow-[0_8px_20px_rgba(0,102,255,0.28)] transition-all cursor-pointer"
                >
                  Confirm
                </button>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* === STEP 4: UPLOAD SELFIE PHOTO & PAY (STRICTLY FILE UPLOAD, NO CAMERA) === */}
      <AnimatePresence>
        {step === 'upload-photo' && (
          <motion.div
            key="upload-photo-screen"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.16 }}
            className="absolute inset-0 z-50 bg-[#1B1C20] text-white flex flex-col justify-between"
            id="upload-selfie-step"
          >
            {/* Hidden standard file picker (NO capture attribute -> opens device files/gallery, never forces camera) */}
            <input
              ref={fileInputRef}
              id="buy-pass-selfie-file-input"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />

            {/* Top Header */}
            <div className="flex items-center justify-between px-4 pt-5 pb-2">
              <button
                type="button"
                onClick={() => setStep('select-date')}
                aria-label="Back to date selection"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
              >
                <X className="w-4.5 h-4.5" />
              </button>
              <h2 className="text-base font-bold tracking-tight text-white">Upload Photo</h2>
              <div className="w-9" />
            </div>

            {/* Center Circular Selfie Upload Ring */}
            <div className="flex-1 flex flex-col items-center justify-center px-6">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`relative w-[224px] h-[224px] rounded-full overflow-hidden flex flex-col items-center justify-center transition-transform active:scale-[0.98] cursor-pointer ${
                  photoUrl
                    ? 'border-[6px] border-[#059669] bg-slate-900 shadow-[0_0_40px_rgba(5,150,105,0.28)]'
                    : 'border-[3px] border-dashed border-slate-500 bg-slate-800/70 hover:border-sky-400'
                }`}
              >
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt="Uploaded commuter selfie"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2.5 text-center px-6">
                    <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-sky-400">
                      <Upload className="w-7 h-7" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">Upload Selfie Pic</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Choose an image file from device
                      </p>
                    </div>
                  </div>
                )}
              </button>

              <p className="text-xs text-slate-300 text-center leading-relaxed mt-6 max-w-[260px]">
                Your face should be clearly visible.
                <br />
                Can&apos;t change after payment.
              </p>

              {photoError && (
                <div className="mt-3 px-3.5 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{photoError}</span>
                </div>
              )}
            </div>

            {/* Bottom White Action Sheet */}
            <div className="bg-white text-slate-900 rounded-t-[28px] px-5 pt-5 pb-7 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <div className="w-16" />
                <h3 className="text-base font-bold text-slate-600">Buy Bus Pass</h3>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 tabular-nums">
                  <Wallet className="w-3.5 h-3.5 text-[#0066FF]" />
                  ₹{walletBalance}
                </span>
              </div>

              {walletError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 space-y-1.5">
                  <p className="font-semibold">{walletError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      const shortfall = Math.max(1000, selectedTier - walletBalance);
                      onTopUpWallet(shortfall);
                      setWalletError(null);
                    }}
                    className="font-bold text-[#0066FF] hover:underline cursor-pointer"
                  >
                    + Instant Top Up ₹{Math.max(1000, selectedTier - walletBalance)}
                  </button>
                </div>
              )}

              <button
                type="button"
                id="confirm-and-pay-pass-btn"
                onClick={handleConfirmAndPay}
                className="w-full py-3.5 rounded-2xl bg-[#0066FF] hover:bg-[#0052CC] active:scale-[0.98] text-white font-bold text-sm shadow-[0_8px_20px_rgba(0,102,255,0.28)] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                {photoUrl && <CheckCircle2 className="w-4 h-4" />}
                <span>Confirm &amp; Pay ₹{selectedTier}</span>
              </button>

              <button
                type="button"
                id="upload-selfie-file-btn"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-3.5 rounded-2xl bg-[#2A2B30] hover:bg-[#1E1F23] active:scale-[0.98] text-white font-semibold text-sm transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" />
                <span>{photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
