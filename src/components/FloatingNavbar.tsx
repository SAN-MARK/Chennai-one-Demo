import React from 'react';
import { TabType } from '../types';

interface FloatingNavbarProps {
  activeTab: TabType;
  onChangeTab: (tab: TabType) => void;
  onOpenScanner: () => void;
}

/**
 * Exact Chennai One floating pill bottom navigation bar matching reference screenshot:
 * Home (coral signpost) | Tickets (vertical notched) | [Glowing blue-violet BUS OTP sphere] | MTC Pass (arch "1" card) | Account
 */
export default function FloatingNavbar({
  activeTab,
  onChangeTab,
  onOpenScanner,
}: FloatingNavbarProps) {
  const isTicketsView = activeTab === 'ticket';

  const getIconColor = (tab: TabType) =>
    activeTab === tab ? 'text-[#ff4c40]' : 'text-[#9a9a9a] hover:text-[#666666]';

  const getLabelColor = (tab: TabType) =>
    activeTab === tab ? 'font-semibold text-[#3f3f46]' : 'font-medium text-[#8a8a8a]';

  return (
    <>
      <nav
        id="sticky-bottom-nav"
        aria-label="Primary Navigation"
        className="absolute inset-x-4 bottom-[max(1.35rem,calc(env(safe-area-inset-bottom)+0.75rem))] h-[62px] px-2.5 rounded-full bg-white shadow-[0_10px_30px_rgba(15,23,42,0.12),0_2px_8px_rgba(15,23,42,0.05)] flex items-center justify-between z-40 select-none"
      >
        {/* 1. Home (Exact double-arrow coral signpost icon) */}
        <button
          type="button"
          onClick={() => onChangeTab('home')}
          aria-current={activeTab === 'home' ? 'page' : undefined}
          className={`flex-1 min-w-[44px] h-12 flex flex-col items-center justify-center gap-[3px] cursor-pointer active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4c40]/40 rounded-full ${getIconColor('home')}`}
        >
          <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] fill-current" aria-hidden="true">
            {/* Top arrow pointing right */}
            <path d="M5 4.2h11.6c.35 0 .68.15.9.42l2.1 2.48-2.1 2.48a1.18 1.18 0 0 1-.9.42H5a1 1 0 0 1-1-1V5.2a1 1 0 0 1 1-1Z" />
            {/* Bottom arrow pointing left */}
            <path d="M19 11.4H7.4c-.35 0-.68.15-.9.42l-2.1 2.48 2.1 2.48c.22.27.55.42.9.42H19a1 1 0 0 0 1-1V12.4a1 1 0 0 0-1-1Z" />
            {/* Center stem below */}
            <rect x="10.9" y="16.8" width="2.2" height="4.8" rx="1.1" />
          </svg>
          <span className={`text-[10.5px] font-sans leading-none whitespace-nowrap ${getLabelColor('home')}`}>
            Home
          </span>
        </button>

        {/* 2. Tickets (Exact solid vertical notched ticket silhouette) */}
        <button
          type="button"
          onClick={() => onChangeTab('ticket')}
          aria-current={activeTab === 'ticket' ? 'page' : undefined}
          className={`flex-1 min-w-[44px] h-12 flex flex-col items-center justify-center gap-[3px] cursor-pointer active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4c40]/40 rounded-full ${getIconColor('ticket')}`}
        >
          <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] fill-current" aria-hidden="true">
            <path d="M6.8 3.2A1.8 1.8 0 0 0 5 5v14a1.8 1.8 0 0 0 1.8 1.8h2.5a2.7 2.7 0 0 1 5.4 0h2.5A1.8 1.8 0 0 0 19 19V5a1.8 1.8 0 0 0-1.8-1.8h-2.5a2.7 2.7 0 0 1-5.4 0H6.8Z" />
          </svg>
          <span className={`text-[10.5px] font-sans leading-none whitespace-nowrap ${getLabelColor('ticket')}`}>
            Tickets
          </span>
        </button>

        {/* 3. Prominent Center Glowing Blue-Violet BUS OTP Sphere */}
        <div className="relative w-[82px] h-full flex items-center justify-center shrink-0">
          <button
            type="button"
            onClick={onOpenScanner}
            aria-label={isTicketsView ? 'Scan Bus Ticket' : 'Open Bus OTP Scanner'}
            className="w-[78px] h-[74px] -my-2 rounded-full text-white shadow-[0_10px_24px_rgba(74,92,255,0.44)] flex flex-col items-center justify-center gap-[3px] cursor-pointer active:scale-95 hover:brightness-105 transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#4a5cff]/40 relative overflow-hidden"
            style={{
              background:
                'radial-gradient(65% 48% at 50% 8%, rgba(215, 200, 255, 0.72) 0%, rgba(124, 92, 255, 0) 100%), linear-gradient(155deg, #2166ff 0%, #3d52ff 48%, #6e42ff 100%)',
            }}
          >
            {/* Scan corner frame with 4 solid white rounded vertical OTP bars */}
            <div className="relative w-[42px] h-[25px] flex items-center justify-center">
              <span className="absolute top-0 left-0 w-[8px] h-[8px] border-t-[2px] border-l-[2px] border-white/95 rounded-tl-[4px]" />
              <span className="absolute top-0 right-0 w-[8px] h-[8px] border-t-[2px] border-r-[2px] border-white/95 rounded-tr-[4px]" />
              <span className="absolute bottom-0 left-0 w-[8px] h-[8px] border-b-[2px] border-l-[2px] border-white/95 rounded-bl-[4px]" />
              <span className="absolute bottom-0 right-0 w-[8px] h-[8px] border-b-[2px] border-r-[2px] border-white/95 rounded-br-[4px]" />

              {isTicketsView ? (
                <div className="flex items-center gap-1 text-white">
                  <svg viewBox="0 0 24 24" className="w-[15px] h-[15px] fill-current" aria-hidden="true">
                    <path d="M4 6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v9a2 2 0 0 1-1.5 1.94V19a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1h-7v1a1 1 0 0 1-1 1H6.5a1 1 0 0 1-1-1v-2.06A2 2 0 0 1 4 15V6Zm2 2v4h12V8H6Zm2 6.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm8 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" />
                  </svg>
                  <svg viewBox="0 0 24 24" className="w-[14px] h-[14px] fill-current" aria-hidden="true">
                    <path d="M6.8 3.2A1.8 1.8 0 0 0 5 5v14a1.8 1.8 0 0 0 1.8 1.8h2.5a2.7 2.7 0 0 1 5.4 0h2.5A1.8 1.8 0 0 0 19 19V5a1.8 1.8 0 0 0-1.8-1.8h-2.5a2.7 2.7 0 0 1-5.4 0H6.8Z" />
                  </svg>
                </div>
              ) : (
                <div className="flex items-center gap-[3.2px]">
                  <span className="w-[6.2px] h-[14px] rounded-[2.6px] bg-white" />
                  <span className="w-[6.2px] h-[14px] rounded-[2.6px] bg-white" />
                  <span className="w-[6.2px] h-[14px] rounded-[2.6px] bg-white" />
                  <span className="w-[6.2px] h-[14px] rounded-[2.6px] bg-white" />
                </div>
              )}
            </div>

            <span className="text-[8px] font-sans font-extrabold uppercase tracking-[0.04em] leading-none text-white whitespace-nowrap">
              {isTicketsView ? 'BUS TICKET' : 'BUS OTP'}
            </span>
          </button>
        </div>

        {/* 4. MTC Pass (Exact rounded card with white curved arch + cutout "1") */}
        <button
          type="button"
          onClick={() => onChangeTab('passes')}
          aria-current={activeTab === 'passes' ? 'page' : undefined}
          className={`flex-1 min-w-[44px] h-12 flex flex-col items-center justify-center gap-[3px] cursor-pointer active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4c40]/40 rounded-full ${getIconColor('passes')}`}
        >
          <svg viewBox="0 0 28 24" className="w-[24px] h-[21px]" aria-hidden="true">
            <mask id="mtc-pass-cutout-mask">
              <rect x="1.5" y="2.5" width="25" height="19" rx="5.5" fill="white" />
              {/* Thick sweeping curved white arch cutting across top half */}
              <path
                d="M-1 13.8 C 4.5 5.2, 23.5 5.2, 29 13.8"
                fill="none"
                stroke="black"
                strokeWidth="3.3"
                strokeLinecap="round"
              />
              {/* Bold "1" rising cleanly from bottom edge */}
              <path
                d="M15.4 23.5 L15.4 11.4 L13.1 11.4 L8.4 15.1 L10.2 17.2 L12.5 15.3 L12.5 23.5 Z"
                fill="black"
              />
            </mask>
            <rect
              x="1.5"
              y="2.5"
              width="25"
              height="19"
              rx="5.5"
              className="fill-current"
              mask="url(#mtc-pass-cutout-mask)"
            />
          </svg>
          <span className={`text-[10.5px] font-sans leading-none whitespace-nowrap ${getLabelColor('passes')}`}>
            MTC Pass
          </span>
        </button>

        {/* 5. Account (Exact soft round-headed person silhouette) */}
        <button
          type="button"
          onClick={() => onChangeTab('profile')}
          aria-current={activeTab === 'profile' ? 'page' : undefined}
          className={`flex-1 min-w-[44px] h-12 flex flex-col items-center justify-center gap-[3px] cursor-pointer active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4c40]/40 rounded-full ${getIconColor('profile')}`}
        >
          <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] fill-current" aria-hidden="true">
            <circle cx="12" cy="7.6" r="4.2" />
            <path d="M4.2 19.6c0-3.5 3.45-6.1 7.8-6.1s7.8 2.6 7.8 6.1a1.4 1.4 0 0 1-1.4 1.4H5.6a1.4 1.4 0 0 1-1.4-1.4Z" />
          </svg>
          <span className={`text-[10.5px] font-sans leading-none whitespace-nowrap ${getLabelColor('profile')}`}>
            Account
          </span>
        </button>
      </nav>

      {/* Thin Android gesture bar below the floating pill */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 w-[104px] h-[4px] rounded-full z-40 ${
          activeTab === 'passes' ? 'bg-white/40' : 'bg-[#5f6368]/65'
        }`}
      />
    </>
  );
}
