import React, { useState } from 'react';
import {
  LayoutGrid,
  CreditCard,
  Trash2,
  ChevronRight,
  Contact,
  ShieldCheck,
  ListChecks,
  CheckCircle2,
  X,
} from 'lucide-react';
import { AccountPageHeader } from './AccountSubPagesPrimary';

/* 6. HELP AND SUPPORT PAGE */
const FAQ_ITEMS: { label: string; answer: string; icon?: 'card' }[] = [
  {
    label: 'Bus Pass',
    answer: 'Monthly MTC passes are valid across Chennai city limits. Tap MTC Pass in the bottom bar to view, zoom your selfie, or renew.',
  },
  {
    label: 'About the app',
    answer: 'Chennai One unifies MTC Bus, Metro Rail, Suburban Train, and ONDC last-mile rides under one commuter app.',
  },
  {
    label: 'App Registration',
    answer: 'Register using your mobile number and email address to access digital passes and saved ride history.',
  },
  {
    label: 'App Features',
    answer: 'Includes live Chennai bus tracking, 5-character Bus OTP ticket booking, QR scanning, and saved Favourites.',
  },
  {
    label: 'Payment Related',
    icon: 'card',
    answer: 'Payments support CUMTA UPI 1-Click and your Transit Wallet in INR (₹). Failed debits auto-refund in 2–5 business days.',
  },
  {
    label: 'QR Code & Validation',
    answer: 'Show the live activated ticket QR code to the conductor. Tickets remain valid only on the listed fleet ID.',
  },
  {
    label: 'Journey Related',
    answer: 'Use Live Map or Select bus stop on Home to track approaching MTC routes 21G, 102, 19B, and 570.',
  },
  {
    label: 'Ticket Booking',
    answer: 'Tap the center blue floating button to enter the 5-digit bus code or scan the QR inside the bus.',
  },
  {
    label: 'Security, Safety & Support',
    answer: 'Add Trusted Contacts under Safety to share live trip tracking links and quick emergency check-ins.',
  },
];

export const HelpSupportPage: React.FC<{ onBack: () => void; onToast: (m: string) => void }> = ({
  onBack,
  onToast,
}) => {
  const [selectedFaq, setSelectedFaq] = useState<{ label: string; answer: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="flex flex-col min-h-full bg-[#fafafa] text-slate-900 pb-28">
      <AccountPageHeader title="Help and Support" onBack={onBack} />
      <div className="px-4 pt-3 space-y-5">
        <div className="space-y-2.5">
          <h3 className="text-[15px] font-bold text-slate-800 px-1">Frequently Asked Questions</h3>
          <div className="bg-white rounded-[20px] shadow-[0_1px_8px_rgba(15,23,42,0.04)] border border-slate-100 divide-y divide-slate-100 overflow-hidden">
            {FAQ_ITEMS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setSelectedFaq(item)}
                className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  {item.icon === 'card' ? (
                    <CreditCard className="w-5 h-5 text-slate-900" />
                  ) : (
                    <LayoutGrid className="w-5 h-5 text-slate-900 fill-slate-900" />
                  )}
                  <span className="text-[14.5px] font-semibold text-slate-900">{item.label}</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-[15px] font-bold text-slate-800 px-1">Report an Issue</h3>
          <div className="bg-white rounded-[20px] shadow-[0_1px_8px_rgba(15,23,42,0.04)] border border-slate-100 divide-y divide-slate-100 overflow-hidden">
            {['App Related', 'Pass Related', 'Report An Issue'].map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => onToast(`${label} support ticket drafted`)}
                className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <LayoutGrid className="w-5 h-5 text-slate-900 fill-slate-900" />
                  <span className="text-[14.5px] font-semibold text-slate-900">{label}</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
            ))}
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-rose-50 transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <Trash2 className="w-5 h-5 text-slate-900" />
                <span className="text-[14.5px] font-semibold text-slate-900">Delete Account</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>
      </div>

      {selectedFaq && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center p-4"
          onClick={() => setSelectedFaq(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] bg-white rounded-[28px] p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-slate-900">{selectedFaq.label}</h4>
              <button
                type="button"
                onClick={() => setSelectedFaq(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{selectedFaq.answer}</p>
            <button
              type="button"
              onClick={() => setSelectedFaq(null)}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-5"
          onClick={() => setConfirmDelete(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[330px] bg-white rounded-[24px] p-5 text-center space-y-4 shadow-2xl"
          >
            <h4 className="text-base font-bold text-slate-900">Delete Account?</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              This will remove your saved passes, favourites, and ride history from this device.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  onToast('Account deletion request submitted');
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#ea4b51] text-white font-bold text-sm cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* 7. SAFETY PAGE */
const SafetyBannerSvg = () => (
  <svg viewBox="0 0 320 132" className="w-full h-[128px] rounded-[16px]" aria-hidden="true">
    <rect width="320" height="132" fill="#4f75e8" />
    <path d="M0 95 Q100 72 200 100 T320 82 L320 132 L0 132 Z" fill="#3a5fd1" />
    {/* Phone mockup on left */}
    <g transform="rotate(-10 85 75)">
      <rect x="44" y="18" width="76" height="114" rx="12" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
      <rect x="50" y="28" width="64" height="92" rx="6" fill="#ffffff" />
      <text x="58" y="42" fontSize="6.5" fontWeight="700" fill="#334155">Share Ride</text>
      {[54, 70, 86].map((y, idx) => (
        <g key={y}>
          <circle cx="62" cy={y} r="5.5" fill={idx === 0 ? '#facc15' : idx === 1 ? '#60a5fa' : '#fb7185'} />
          <rect x="72" y={y - 2} width="26" height="3.5" rx="2" fill="#cbd5e1" />
        </g>
      ))}
      <rect x="58" y="100" width="48" height="12" rx="6" fill="#1e293b" />
      <text x="82" y="108" fontSize="5.5" fontWeight="700" fill="#ffffff" textAnchor="middle">Share Link</text>
    </g>
    {/* Three friendly bubbles */}
    <circle cx="176" cy="64" r="30" fill="#bfdbfe" stroke="#ffffff" strokeWidth="2" />
    <circle cx="176" cy="57" r="9" fill="#f59e0b" />
    <path d="M161 84 C161 70 191 70 191 84 Z" fill="#f97316" />

    <circle cx="226" cy="64" r="30" fill="#fda4af" stroke="#ffffff" strokeWidth="2" />
    <circle cx="226" cy="57" r="9" fill="#7c2d12" />
    <path d="M211 84 C211 70 241 70 241 84 Z" fill="#fef08a" />

    <circle cx="276" cy="64" r="28" fill="#fef08a" stroke="#ffffff" strokeWidth="2" />
    <circle cx="276" cy="57" r="8.5" fill="#92400e" />
    <path d="M262 82 C262 70 290 70 290 82 Z" fill="#a855f7" />
  </svg>
);

export const SafetyPage: React.FC<{ onBack: () => void; onToast: (m: string) => void }> = ({
  onBack,
  onToast,
}) => {
  const [completed, setCompleted] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('co_safety_done') || '[]');
    } catch {
      return [];
    }
  });
  const [dotIdx, setDotIdx] = useState(0);

  const toggleSetup = (key: string, label: string) => {
    const next = completed.includes(key)
      ? completed.filter((k) => k !== key)
      : [...completed, key];
    setCompleted(next);
    localStorage.setItem('co_safety_done', JSON.stringify(next));
    onToast(`${label} ${next.includes(key) ? 'configured' : 'unchecked'}`);
  };

  return (
    <div className="flex flex-col min-h-full bg-[#fafafa] text-slate-900 pb-28">
      <AccountPageHeader title="Safety" onBack={onBack} />
      <div className="px-4 pt-3 space-y-4">
        {/* Hero Card */}
        <button
          type="button"
          onClick={() => setDotIdx((d) => (d + 1) % 4)}
          className="w-full text-left bg-white rounded-[22px] p-3.5 shadow-[0_1px_8px_rgba(15,23,42,0.04)] border border-slate-100 space-y-3 cursor-pointer"
        >
          <SafetyBannerSvg />
          <div className="px-1">
            <h3 className="text-[16px] font-bold text-slate-900">Trusted Contacts</h3>
            <p className="text-[13px] text-slate-500 leading-snug mt-0.5">
              Share ride details with trusted contacts for added safety
            </p>
          </div>
        </button>

        {/* Carousel dots */}
        <div className="flex items-center justify-center gap-1.5">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                dotIdx === i ? 'w-4 bg-slate-500' : 'w-1.5 bg-slate-300'
              }`}
            />
          ))}
        </div>

        {/* Safety setup header */}
        <div className="flex items-center justify-between px-1 pt-1">
          <h3 className="text-[17px] font-bold text-slate-900">Safety setup</h3>
          <span className="text-[13px] font-semibold text-slate-500">
            {completed.length}/3 Complete
          </span>
        </div>

        {/* Setup Cards */}
        <div className="space-y-3">
          {/* Trusted Contacts with blue footer ribbon */}
          <button
            type="button"
            onClick={() => toggleSetup('contacts', 'Trusted Contacts')}
            className="w-full text-left bg-white rounded-[20px] shadow-[0_1px_8px_rgba(15,23,42,0.04)] border border-slate-100 overflow-hidden cursor-pointer"
          >
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <Contact className="w-5 h-5 text-[#0069e8]" />
                <span className="text-[15px] font-bold text-slate-900">Trusted Contacts</span>
              </div>
              {completed.includes('contacts') ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-300" />
              )}
            </div>
            <div className="bg-[#0069e8] text-white text-[12px] font-bold px-4 py-2">
              Enables Live Tracking and In App Chat
            </div>
          </button>

          <button
            type="button"
            onClick={() => toggleSetup('checkins', 'Safety Check ins')}
            className="w-full text-left bg-white rounded-[20px] p-4 shadow-[0_1px_8px_rgba(15,23,42,0.04)] border border-slate-100 flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <ShieldCheck className="w-5 h-5 text-[#0069e8]" />
              <span className="text-[15px] font-bold text-slate-900">Safety Check ins</span>
            </div>
            {completed.includes('checkins') ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-300" />
            )}
          </button>

          <button
            type="button"
            onClick={() => toggleSetup('emergency', 'Emergency Actions')}
            className="w-full text-left bg-white rounded-[20px] p-4 shadow-[0_1px_8px_rgba(15,23,42,0.04)] border border-slate-100 flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <ListChecks className="w-5 h-5 text-[#0069e8]" />
              <span className="text-[15px] font-bold text-slate-900">Emergency Actions</span>
            </div>
            {completed.includes('emergency') ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-300" />
            )}
          </button>
        </div>

        {/* More Safety Measures */}
        <div className="pt-2 space-y-2.5">
          <h3 className="text-[17px] font-bold text-slate-900 px-1">More Safety Measures</h3>
          {['How can trusted contacts help?', 'Driver Safety Standards'].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onToast(item)}
              className="w-full text-left bg-white rounded-[20px] p-4 shadow-[0_1px_8px_rgba(15,23,42,0.04)] border border-slate-100 flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <Contact className="w-5 h-5 text-[#0069e8]" />
                <span className="text-[14.5px] font-bold text-slate-900">{item}</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-300" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* 8. ABOUT PAGE */
export const AboutPage: React.FC<{ onBack: () => void; onToast: (m: string) => void }> = ({
  onBack,
  onToast,
}) => (
  <div className="flex flex-col min-h-full bg-[#fafafa] text-slate-900 pb-28">
    <AccountPageHeader title="About" onBack={onBack} />
    <div className="px-5 pt-4 flex flex-col items-center text-center space-y-5">
      {/* Chennai One squircle icon */}
      <div className="w-12 h-12 rounded-[14px] bg-gradient-to-br from-[#ff3b30] via-[#e60067] to-[#ff6b00] shadow-md flex items-center justify-center">
        <svg viewBox="0 0 48 48" className="w-8 h-8 text-white fill-none stroke-current" aria-hidden="true">
          <path d="M24 9 A15 15 0 1 0 34 34" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M24.5 17 L24.5 31 M19.5 22 L24.5 17" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      <p className="text-[14px] font-semibold text-slate-800 leading-[1.6] text-justify">
        Chennai One is your all-in-one mobility solution, seamlessly connecting you to public
        transportation networks with just a few taps. Access trains, metros, and buses alongside
        convenient last-mile taxi services via ONDC — all unified in a single, intuitive
        interface. We intelligently build efficient journey combinations, prioritizing public
        transit while ensuring your complete door-to-door travel needs are met.
      </p>

      <div className="flex flex-col items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => onToast('Opening Terms & Conditions')}
          className="px-6 py-2.5 rounded-full bg-[#eef0f3] hover:bg-slate-200 text-slate-900 font-bold text-[13.5px] cursor-pointer"
        >
          Terms & Conditions
        </button>
        <button
          type="button"
          onClick={() => onToast('Opening Privacy Policy')}
          className="px-6 py-2.5 rounded-full bg-[#eef0f3] hover:bg-slate-200 text-slate-900 font-bold text-[13.5px] cursor-pointer"
        >
          Privacy Policy
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 w-full text-left pt-2">
        <div className="bg-white border border-slate-200/80 rounded-[18px] p-3.5 space-y-1.5">
          <h4 className="text-[12.5px] font-bold text-slate-900">Corporate Address</h4>
          <p className="text-[11.5px] text-slate-500 leading-relaxed break-words">
            Chennai Unified Metropolitan Transport Authority (CUMTA) 7th Floor, MetroS, No.327,
            Anna Salai, Nandanam Chennai, Tamil Nadu - 600035. Website: https://cumta.tn.gov.in/
          </p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-[18px] p-3.5 space-y-1.5">
          <h4 className="text-[12.5px] font-bold text-slate-900">Registered Address</h4>
          <p className="text-[11.5px] text-slate-500 leading-relaxed break-words">
            Chennai Unified Metropolitan Transport Authority (CUMTA) 7th Floor, MetroS, No.327,
            Anna Salai, Nandanam Chennai, Tamil Nadu - 600035. Website: https://cumta.tn.gov.in/
          </p>
        </div>
      </div>

      <p className="text-[13.5px] font-bold text-slate-500 pt-1">v3.7.2(704)</p>
    </div>
  </div>
);

/* 9. APP LANGUAGE PAGE */
const LANGUAGES = [
  { code: 'ta', native: 'தமிழ்', english: 'Tamil' },
  { code: 'en', native: 'English', english: 'English' },
  { code: 'kn', native: 'ಕನ್ನಡ', english: 'Kannada' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi' },
];

export const AppLanguagePage: React.FC<{ onBack: () => void; onToast: (m: string) => void }> = ({
  onBack,
  onToast,
}) => {
  const [selected, setSelected] = useState<string>(
    () => localStorage.getItem('co_app_language') || 'en'
  );

  return (
    <div className="flex flex-col h-full bg-white text-slate-900">
      <AccountPageHeader title="App Language" onBack={onBack} />
      <div className="flex-1 overflow-y-auto no-scrollbar px-5 pt-3 pb-28 space-y-4">
        <p className="text-[15.5px] font-bold text-slate-900 leading-snug">
          Choose your preferred language for all text and voice content on the app
        </p>

        <div className="space-y-3">
          {LANGUAGES.map((lang) => {
            const isSelected = selected === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => setSelected(lang.code)}
                className={`w-full text-left rounded-[18px] px-4 py-3.5 flex items-center gap-3.5 border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#fff9eb] border-[#d4af37]'
                    : 'bg-white border-slate-200/80 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    isSelected ? 'border-slate-900' : 'border-slate-400'
                  }`}
                >
                  {isSelected && <span className="w-2.5 h-2.5 rounded-full bg-slate-900" />}
                </span>
                <div>
                  <p className="text-[15px] font-bold text-slate-900 leading-tight">
                    {lang.native}
                  </p>
                  <p className="text-[12.5px] font-medium text-slate-500 mt-0.5">{lang.english}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-5 pt-3 pb-24 bg-white shrink-0">
        <button
          type="button"
          onClick={() => {
            localStorage.setItem('co_app_language', selected);
            const chosen = LANGUAGES.find((l) => l.code === selected);
            onToast(`Language updated to ${chosen?.english || 'English'}`);
            onBack();
          }}
          className="w-full py-3.5 rounded-2xl bg-[#ea4b51] hover:bg-[#dc3c42] text-white font-bold text-[15px] shadow-md active:scale-[0.98] transition-all cursor-pointer"
        >
          Confirm App Language
        </button>
      </div>
    </div>
  );
};
