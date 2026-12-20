import React, { useState } from 'react';
import {
  ArrowLeft,
  Plus,
  ChevronRight,
  UserCheck,
  Accessibility,
  Bus,
  Train,
  Check,
  MapPin,
  X,
  Trash2,
} from 'lucide-react';
import { Bus3DIcon } from '../TransitIllustrations';
import { TicketItem } from '../TicketSimulator';

export const AccountPageHeader: React.FC<{
  title: string;
  onBack: () => void;
  variant?: 'pill' | 'plain';
}> = ({ title, onBack, variant = 'pill' }) => (
  <div className="relative flex items-center justify-center px-4 pt-3 pb-3 bg-[#fafafa] shrink-0">
    {variant === 'pill' ? (
      <>
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="absolute left-4 w-10 h-10 rounded-full bg-white border border-slate-200/80 shadow-xs flex items-center justify-center text-slate-800 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
        </button>
        <h2 className="text-[17px] font-bold text-[#2c2f33] tracking-tight">{title}</h2>
      </>
    ) : (
      <div className="w-full flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="w-9 h-9 -ml-1 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
        </button>
        <h2 className="text-[18px] font-bold text-[#3f444a] tracking-tight">{title}</h2>
      </div>
    )}
  </div>
);

/** Reusable iOS/Android clean toggle switch */
const SwitchToggle: React.FC<{
  checked: boolean;
  onChange: () => void;
  color?: 'blue' | 'slate';
  label: string;
}> = ({ checked, onChange, color = 'blue', label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    className={`w-[46px] h-[26px] rounded-full p-0.5 transition-colors flex items-center shrink-0 cursor-pointer ${
      checked
        ? color === 'blue'
          ? 'bg-[#0052cc] justify-end'
          : 'bg-slate-800 justify-end'
        : 'bg-[#e8ebee] justify-start'
    }`}
  >
    <span className="w-[22px] h-[22px] rounded-full bg-white shadow-sm block" />
  </button>
);

/** Cozy 3D isometric cottage illustration for Favourites page */
const House3DIllustration = () => (
  <svg viewBox="0 0 120 92" className="w-[116px] h-[88px] mx-auto" aria-hidden="true">
    <ellipse cx="60" cy="70" rx="46" ry="15" fill="#14532d" opacity="0.9" />
    <ellipse cx="60" cy="68" rx="45" ry="14" fill="#166534" />
    {/* Little tree on right */}
    <rect x="85" y="47" width="4" height="16" rx="1" fill="#78350f" />
    <circle cx="87" cy="40" r="11" fill="#22c55e" />
    <circle cx="93" cy="44" r="7" fill="#4ade80" />
    {/* House walls */}
    <path d="M32 42 L62 56 L62 72 L32 58 Z" fill="#fef3c7" />
    <path d="M62 56 L84 44 L84 61 L62 72 Z" fill="#fde68a" />
    {/* Terracotta pitched roof */}
    <path d="M26 42 L52 18 L89 35 L62 56 Z" fill="#ea8a6b" />
    <path d="M26 42 L52 18 L62 56 Z" fill="#d97757" />
    {/* Roof shingles accents */}
    <path d="M40 34 L46 28 M50 38 L56 32 M46 44 L52 38" stroke="#c2410c" strokeWidth="1.5" opacity="0.4" />
    {/* Door & windows */}
    <path d="M68 57 L74 54 L74 66 L68 69 Z" fill="#451a03" />
    <rect x="40" y="49" width="8" height="9" rx="1" fill="#334155" transform="skewY(25)" />
    <rect x="50" y="54" width="6" height="8" rx="1" fill="#334155" transform="skewY(25)" />
  </svg>
);

/* 1. FAVOURITES PAGE */
export const FavouritesPage: React.FC<{ onBack: () => void; onToast: (m: string) => void }> = ({
  onBack,
  onToast,
}) => {
  const [homeAddr, setHomeAddr] = useState<string>(() => localStorage.getItem('co_fav_home') || '');
  const [workAddr, setWorkAddr] = useState<string>(() => localStorage.getItem('co_fav_work') || '');
  const [editing, setEditing] = useState<'home' | 'work' | null>(null);
  const [draft, setDraft] = useState('');

  const saveAddress = () => {
    const trimmed = draft.trim();
    if (!trimmed || !editing) return;
    if (editing === 'home') {
      setHomeAddr(trimmed);
      localStorage.setItem('co_fav_home', trimmed);
      onToast('Home location saved');
    } else {
      setWorkAddr(trimmed);
      localStorage.setItem('co_fav_work', trimmed);
      onToast('Work location saved');
    }
    setEditing(null);
    setDraft('');
  };

  return (
    <div className="flex flex-col min-h-full bg-[#fafafa] text-slate-900 pb-28">
      <AccountPageHeader title="Favourites" onBack={onBack} />
      <div className="px-4 pt-4 space-y-4">
        {/* Dashed Add Home Card */}
        <div className="bg-white border border-dashed border-slate-300 rounded-[24px] p-6 text-center space-y-3">
          <House3DIllustration />
          <h3 className="text-[16px] font-bold text-slate-900">
            {homeAddr ? 'Home Saved' : 'Add Home'}
          </h3>
          <p className="text-[13.5px] font-medium text-slate-500 max-w-[260px] mx-auto leading-snug">
            {homeAddr
              ? homeAddr
              : 'Adding home address helps you to find commutes more easily'}
          </p>

          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setEditing('home');
                setDraft(homeAddr);
              }}
              className="bg-[#232528] hover:bg-black text-[#f06458] font-bold text-[14px] px-5 py-3 rounded-2xl inline-flex items-center gap-2 active:scale-95 transition-transform cursor-pointer"
            >
              <span className="w-5 h-5 rounded-full border border-[#f06458] flex items-center justify-center">
                <Plus className="w-3.5 h-3.5" />
              </span>
              <span>{homeAddr ? 'Edit Home Location' : 'Enter Home Location'}</span>
            </button>
            {homeAddr && (
              <button
                type="button"
                aria-label="Remove Home"
                onClick={() => {
                  setHomeAddr('');
                  localStorage.removeItem('co_fav_home');
                  onToast('Home location removed');
                }}
                className="p-3 rounded-2xl bg-slate-100 text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Add Work Bar */}
        <button
          type="button"
          onClick={() => {
            setEditing('work');
            setDraft(workAddr);
          }}
          className="w-full bg-[#e3e5e8] hover:bg-[#d7dadf] text-slate-900 font-bold text-[14.5px] px-4 py-3.5 rounded-[16px] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
        >
          <span className="w-5 h-5 rounded-full border border-slate-700 flex items-center justify-center shrink-0">
            <Plus className="w-3.5 h-3.5" />
          </span>
          <span className="truncate">{workAddr ? `Work: ${workAddr}` : 'Add Work'}</span>
        </button>

        {/* Inline Editor */}
        {editing && (
          <div className="bg-white rounded-[20px] p-4 border border-slate-200 shadow-md space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#ea4b51]" />
                {editing === 'home' ? 'Enter Home Address' : 'Enter Work Address'}
              </span>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="e.g. Velachery Vijayanagar, Chennai"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-800"
            />
            <button
              type="button"
              onClick={saveAddress}
              className="w-full py-2.5 rounded-xl bg-[#232528] text-white font-bold text-sm cursor-pointer"
            >
              Save Location
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* 2. PREFERENCES PAGE */
export const PreferencesPage: React.FC<{ onBack: () => void; onToast: (m: string) => void }> = ({
  onBack,
  onToast,
}) => {
  const [driverSelect, setDriverSelect] = useState<boolean>(
    () => localStorage.getItem('co_pref_driver') === 'true'
  );
  const [specialAssist, setSpecialAssist] = useState<boolean>(
    () => localStorage.getItem('co_pref_assist') === 'true'
  );
  const [meterMode, setMeterMode] = useState<string>(
    () => localStorage.getItem('co_pref_meter') || '5s • High GPS Accuracy'
  );
  const [showMeter, setShowMeter] = useState(false);

  const toggleDriver = () => {
    const next = !driverSelect;
    setDriverSelect(next);
    localStorage.setItem('co_pref_driver', String(next));
    onToast(`Driver selection ${next ? 'enabled' : 'disabled'}`);
  };

  const toggleAssist = () => {
    const next = !specialAssist;
    setSpecialAssist(next);
    localStorage.setItem('co_pref_assist', String(next));
    onToast(`Special assistance ${next ? 'enabled' : 'disabled'}`);
  };

  return (
    <div className="flex flex-col min-h-full bg-[#fafafa] text-slate-900 pb-28">
      <AccountPageHeader title="Preferences" onBack={onBack} />
      <div className="px-4 pt-4 space-y-3.5">
        <div className="bg-white rounded-[20px] p-4 shadow-[0_1px_8px_rgba(15,23,42,0.04)] border border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <UserCheck className="w-5 h-5 text-slate-800 shrink-0" />
            <div className="min-w-0">
              <p className="text-[14.5px] font-bold text-slate-900">Enable Driver Selection</p>
              <p className="text-[12.5px] font-medium text-slate-400 flex items-center gap-0.5">
                Choose your preferred driver <ChevronRight className="w-3.5 h-3.5" />
              </p>
            </div>
          </div>
          <SwitchToggle checked={driverSelect} onChange={toggleDriver} color="slate" label="Enable Driver Selection" />
        </div>

        <div className="bg-white rounded-[20px] p-4 shadow-[0_1px_8px_rgba(15,23,42,0.04)] border border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-6 h-6 rounded-md bg-slate-800 text-white flex items-center justify-center shrink-0">
              <Accessibility className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[14.5px] font-bold text-slate-900">Special Assistance</p>
              <p className="text-[12.5px] font-medium text-slate-400 flex items-center gap-0.5">
                Personalized ride support <ChevronRight className="w-3.5 h-3.5" />
              </p>
            </div>
          </div>
          <SwitchToggle checked={specialAssist} onChange={toggleAssist} color="slate" label="Special Assistance" />
        </div>

        <button
          type="button"
          onClick={() => setShowMeter((prev) => !prev)}
          className="w-full text-left bg-white rounded-[20px] p-4 shadow-[0_1px_8px_rgba(15,23,42,0.04)] border border-slate-100 flex items-center justify-between gap-3 cursor-pointer"
        >
          <div>
            <p className="text-[14.5px] font-bold text-slate-900">Meter settings</p>
            <p className="text-[12.5px] font-medium text-slate-400">
              Update interval and GPS accuracy
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        {showMeter && (
          <div className="bg-white rounded-[20px] p-3 border border-slate-200 space-y-1.5">
            {['5s • High GPS Accuracy', '10s • Balanced Mode', '30s • Battery Saver'].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setMeterMode(opt);
                  localStorage.setItem('co_pref_meter', opt);
                  onToast(`Meter updated: ${opt}`);
                  setShowMeter(false);
                }}
                className={`w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold flex items-center justify-between cursor-pointer ${
                  meterMode === opt ? 'bg-blue-50 text-[#0052cc]' : 'hover:bg-slate-50 text-slate-700'
                }`}
              >
                <span>{opt}</span>
                {meterMode === opt && <Check className="w-4 h-4" />}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* 3. TRANSIT PREFERENCES PAGE */
export const TransitPreferencesPage: React.FC<{ onBack: () => void; onToast: (m: string) => void }> = ({
  onBack,
  onToast,
}) => {
  const [busOn, setBusOn] = useState(true);
  const [metroOn, setMetroOn] = useState(true);
  const [trainOn, setTrainOn] = useState(true);
  const [lastMileOn, setLastMileOn] = useState(true);
  const [busTiers, setBusTiers] = useState<string[]>(['Ordinary', 'Express', 'Deluxe', 'AC']);
  const [trainClasses, setTrainClasses] = useState<string[]>(['First Class', 'Second Class']);

  const toggleChip = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  return (
    <div className="flex flex-col h-full bg-white text-slate-900">
      <AccountPageHeader title="Transit Preferences" onBack={onBack} variant="plain" />
      <div className="flex-1 overflow-y-auto no-scrollbar px-5 pt-2 pb-28 space-y-5">
        {/* Bus Transit */}
        <div className="pb-5 border-b border-slate-100 space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-[#fef3c7] text-[#451a03] flex items-center justify-center">
                <Bus className="w-5 h-5" />
              </span>
              <div>
                <p className="text-[15.5px] font-bold text-slate-900">Bus Transit</p>
                <p className="text-[12.5px] text-slate-500">Frequently available</p>
              </div>
            </div>
            <SwitchToggle checked={busOn} onChange={() => setBusOn((p) => !p)} label="Bus Transit" />
          </div>
          {busOn && (
            <div className="flex flex-wrap gap-2">
              {['Ordinary', 'Express', 'Deluxe', 'AC'].map((tier) => {
                const active = busTiers.includes(tier);
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => toggleChip(busTiers, setBusTiers, tier)}
                    className={`px-3 py-1.5 rounded-xl text-[12.5px] font-semibold border inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      active
                        ? 'border-[#0066cc] text-[#0066cc] bg-blue-50/40'
                        : 'border-slate-200 text-slate-500 bg-white'
                    }`}
                  >
                    <span>{tier}</span>
                    {active && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Metro Transit */}
        <div className="pb-5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[#dbeafe] text-[#0f172a] flex items-center justify-center">
              <Train className="w-5 h-5" />
            </span>
            <div>
              <p className="text-[15.5px] font-bold text-slate-900">Metro Transit</p>
              <p className="text-[12.5px] text-slate-500">Less Frequently available</p>
            </div>
          </div>
          <SwitchToggle checked={metroOn} onChange={() => setMetroOn((p) => !p)} label="Metro Transit" />
        </div>

        {/* Local Train */}
        <div className="pb-5 border-b border-slate-100 space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-[#dcfce7] text-[#14532d] flex items-center justify-center">
                <Train className="w-5 h-5" />
              </span>
              <div>
                <p className="text-[15.5px] font-bold text-slate-900">Local Train</p>
                <p className="text-[12.5px] text-slate-500">Less Frequently available</p>
              </div>
            </div>
            <SwitchToggle checked={trainOn} onChange={() => setTrainOn((p) => !p)} label="Local Train" />
          </div>
          {trainOn && (
            <div className="flex flex-wrap gap-2">
              {['First Class', 'Second Class'].map((cls) => {
                const active = trainClasses.includes(cls);
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => toggleChip(trainClasses, setTrainClasses, cls)}
                    className={`px-3 py-1.5 rounded-xl text-[12.5px] font-semibold border inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      active
                        ? 'border-[#0066cc] text-[#0066cc] bg-blue-50/40'
                        : 'border-slate-200 text-slate-500 bg-white'
                    }`}
                  >
                    <span>{cls}</span>
                    {active && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Last Mile Connection */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[15.5px] font-bold text-slate-900">Last Mile Connection</p>
            <p className="text-[12.5px] text-slate-500">Frequently available</p>
          </div>
          <SwitchToggle
            checked={lastMileOn}
            onChange={() => setLastMileOn((p) => !p)}
            label="Last Mile Connection"
          />
        </div>
      </div>

      {/* Bottom Confirm CTA */}
      <div className="px-5 pt-3 pb-24 bg-white shrink-0">
        <button
          type="button"
          onClick={() => {
            localStorage.setItem(
              'co_transit_prefs',
              JSON.stringify({ busOn, metroOn, trainOn, lastMileOn, busTiers, trainClasses })
            );
            onToast('Transit preferences saved');
            onBack();
          }}
          className="w-full py-3.5 rounded-2xl bg-[#343434] hover:bg-black text-white font-bold text-[15px] active:scale-[0.98] transition-all cursor-pointer"
        >
          Confirm
        </button>
      </div>
    </div>
  );
};

/* 4. MANAGE PAYMENTS PAGE */
export const ManagePaymentsPage: React.FC<{ onBack: () => void; onToast: (m: string) => void }> = ({
  onBack,
  onToast,
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="flex flex-col min-h-full bg-[#fafafa] text-slate-900 pb-28">
      <div className="bg-white border-b border-slate-100">
        <AccountPageHeader title="Manage Payments" onBack={onBack} variant="plain" />
      </div>
      <div className="px-4 pt-5 space-y-3">
        <p className="text-[13px] font-bold uppercase tracking-wide text-slate-400 px-1">
          CUMTA UPI
        </p>

        <button
          type="button"
          onClick={() => setExpanded((p) => !p)}
          className="w-full text-left bg-white rounded-[20px] p-4 shadow-[0_1px_8px_rgba(15,23,42,0.04)] border border-slate-100 flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            {/* Gold "1" Coin Emblem */}
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#fde047] via-[#eab308] to-[#a16207] flex items-center justify-center shadow-sm shrink-0">
              <span className="text-amber-950 font-black text-base leading-none">1</span>
            </div>
            <div>
              <p className="text-[15px] font-bold text-slate-900">CUMTA UPI Management</p>
              <p className="text-[12.5px] font-medium text-slate-400">
                Manage everything related to your UPI 1-Click
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        {expanded && (
          <div className="bg-white rounded-[20px] p-4 border border-slate-100 space-y-3 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">UPI Handle</span>
              <span className="font-mono font-bold text-slate-900">sanjeev@cumta</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">1-Click Limit</span>
              <span className="font-mono font-bold text-slate-900">₹500 / day</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Status</span>
              <span className="font-bold text-emerald-600">Active</span>
            </div>
            <button
              type="button"
              onClick={() => onToast('UPI 1-Click verified and active')}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold cursor-pointer"
            >
              Verify UPI Mandate
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* 5. MY RIDES PAGE */
export const MyRidesPage: React.FC<{
  onBack: () => void;
  tickets: TicketItem[];
  onSelectTicket?: (t: TicketItem) => void;
}> = ({ onBack, tickets, onSelectTicket }) => (
  <div className="flex flex-col min-h-full bg-[#fafafa] text-slate-900 pb-28">
    <AccountPageHeader title="My Rides" onBack={onBack} />
    <div className="px-4 pt-3 space-y-3.5">
      {tickets.map((tkt) => (
        <button
          key={tkt.id}
          type="button"
          onClick={() => onSelectTicket?.(tkt)}
          className="w-full text-left bg-white rounded-[20px] p-4 shadow-[0_1px_8px_rgba(15,23,42,0.04)] border border-slate-100 space-y-3 active:scale-[0.985] transition-transform cursor-pointer overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-[54px] h-[42px] -ml-3 shrink-0 overflow-hidden flex items-center">
                <Bus3DIcon className="w-[68px] h-[50px] max-w-none" />
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-slate-900 truncate">
                  {tkt.date} • {tkt.time}
                </p>
                <p className="text-[12.5px] font-medium text-slate-400">Public Transport</p>
              </div>
            </div>
            <span className="text-[17px] font-bold text-slate-900 shrink-0 font-sans">
              ₹ {tkt.price}
            </span>
          </div>

          <div className="border-t border-slate-100 pt-3 flex items-stretch gap-3">
            {/* Vertical route connector */}
            <div className="flex flex-col items-center py-1 shrink-0" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
              <span className="w-[1.5px] flex-1 bg-slate-200 my-1" />
              <span className="w-2.5 h-2.5 rounded-full border-2 border-[#0066cc] bg-white" />
            </div>
            <div className="space-y-2.5 min-w-0">
              <p className="text-[14px] font-medium text-slate-400 truncate leading-none">
                {tkt.source}
              </p>
              <p className="text-[14px] font-semibold text-slate-900 truncate leading-none">
                {tkt.destination}
              </p>
            </div>
          </div>
        </button>
      ))}
    </div>
  </div>
);
