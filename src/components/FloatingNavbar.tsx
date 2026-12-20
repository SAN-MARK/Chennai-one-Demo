import React from 'react';
import { TabType } from '../types';

interface FloatingNavbarProps {
  activeTab: TabType;
  onChangeTab: (tab: TabType) => void;
  onOpenScanner: () => void;
}

/**
 * Exact Android-style floating pill bottom navigation bar:
 * Home | Tickets | [Center glowing BUS OTP / BUS TICKET button] | MTC Pass | Account
 */
export default function FloatingNavbar({
  activeTab,
  onChangeTab,
  onOpenScanner,
}: FloatingNavbarProps) {
  const isTicketsView = activeTab === 'ticket';

  const getItemColor = (tab: TabType) =>
    activeTab === tab ? 'text-[#f04832]' : 'text-[#8e959e] hover:text-[#4b5563]';

  return (
    <>
      <nav
        id="sticky-bottom-nav"
        aria-label="Primary Navigation"
        className="absolute inset-x-4 bottom-[max(1.35rem,calc(env(safe-area-inset-bottom)+0.75rem))] h-[62px] px-2 rounded-full bg-white shadow-[0_10px_30px_rgba(15,23,42,0.14),0_2px_8px_rgba(15,23,42,0.06)] border border-slate-200/70 flex items-center justify-between z-40 select-none"
      >
        {/* 1. Home (Signpost Icon) */}
        <button
          type="button"
          onClick={() => onChangeTab('home')}
          aria-current={activeTab === 'home' ? 'page' : undefined}
          className={`flex-1 min-w-[44px] h-12 flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f04832]/40 rounded-full ${getItemColor('home')}`}
        >
          <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] fill-current" aria-hidden="true">
            <rect x="11" y="2.5" width="2" height="19" rx="1" />
            <path d="M5 5h12.2l2.3 2.5-2.3 2.5H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
            <path d="M19 11.5H6.8L4.5 14l2.3 2.5H19a1 1 0 0 0 1-1v-3a1 1 0 0 0-1-1Z" />
          </svg>
          <span
            className={`text-[10.5px] font-sans leading-none whitespace-nowrap ${
              activeTab === 'home' ? 'font-bold text-slate-900' : 'font-medium text-[#8e959e]'
            }`}
          >
            Home
          </span>
        </button>

        {/* 2. Tickets (Vertical notched ticket icon) */}
        <button
          type="button"
          onClick={() => onChangeTab('ticket')}
          aria-current={activeTab === 'ticket' ? 'page' : undefined}
          className={`flex-1 min-w-[44px] h-12 flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f04832]/40 rounded-full ${getItemColor('ticket')}`}
        >
          <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] fill-current" aria-hidden="true">
            <path d="M7 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3a2 2 0 0 1 4 0h3a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-3a2 2 0 0 1-4 0H7Z" />
          </svg>
          <span
            className={`text-[10.5px] font-sans leading-none whitespace-nowrap ${
              activeTab === 'ticket' ? 'font-bold text-slate-900' : 'font-medium text-[#8e959e]'
            }`}
          >
            Tickets
          </span>
        </button>

        {/* 3. Prominent Center Glowing Gradient Button (BUS OTP / BUS TICKET) */}
        <div className="relative w-[78px] h-full flex items-center justify-center shrink-0">
          <button
            type="button"
            onClick={onOpenScanner}
            aria-label={isTicketsView ? 'Scan Bus Ticket' : 'Open Bus OTP Scanner'}
            className="w-[74px] h-[74px] -my-2 rounded-full bg-gradient-to-b from-[#1f8cff] via-[#4a5cff] to-[#6a4cff] text-white shadow-[0_10px_24px_rgba(74,92,255,0.48),inset_0_1px_1px_rgba(255,255,255,0.35)] flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-95 hover:brightness-105 transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#4a5cff]/40"
          >
            {/* Scan bracket frame */}
            <div className="relative w-[42px] h-[24px] flex items-center justify-center">
              {/* 4 subtle corner brackets */}
              <span className="absolute top-0 left-0 w-2 h-2 border-t-[1.8px] border-l-[1.8px] border-white/85 rounded-tl-[3px]" />
              <span className="absolute top-0 right-0 w-2 h-2 border-t-[1.8px] border-r-[1.8px] border-white/85 rounded-tr-[3px]" />
              <span className="absolute bottom-0 left-0 w-2 h-2 border-b-[1.8px] border-l-[1.8px] border-white/85 rounded-bl-[3px]" />
              <span className="absolute bottom-0 right-0 w-2 h-2 border-b-[1.8px] border-r-[1.8px] border-white/85 rounded-br-[3px]" />

              {isTicketsView ? (
                /* Tiny bus + ticket icon for Tickets screen */
                <div className="flex items-center gap-1 text-white">
                  <svg viewBox="0 0 24 24" className="w-[15px] h-[15px] fill-current" aria-hidden="true">
                    <path d="M4 6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v9a2 2 0 0 1-1.5 1.94V19a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1h-7v1a1 1 0 0 1-1 1H6.5a1 1 0 0 1-1-1v-2.06A2 2 0 0 1 4 15V6Zm2 2v4h12V8H6Zm2 6.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm8 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" />
                  </svg>
                  <svg viewBox="0 0 24 24" className="w-[14px] h-[14px] fill-current" aria-hidden="true">
                    <path d="M7 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3a2 2 0 0 1 4 0h3a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-3a2 2 0 0 1-4 0H7Z" />
                  </svg>
                </div>
              ) : (
                /* 4 vertical rounded OTP bars for Home / default screens */
                <div className="flex items-center gap-[3.5px]">
                  <span className="w-[5.5px] h-[13px] rounded-[2px] bg-white" />
                  <span className="w-[5.5px] h-[13px] rounded-[2px] bg-white" />
                  <span className="w-[5.5px] h-[13px] rounded-[2px] bg-white" />
                  <span className="w-[5.5px] h-[13px] rounded-[2px] bg-white" />
                </div>
              )}
            </div>

            <span className="text-[7.5px] font-sans font-extrabold uppercase tracking-[0.04em] leading-none text-white whitespace-nowrap">
              {isTicketsView ? 'BUS TICKET' : 'BUS OTP'}
            </span>
          </button>
        </div>

        {/* 4. MTC Pass (Arch badge icon with subtle "1") */}
        <button
          type="button"
          onClick={() => onChangeTab('passes')}
          aria-current={activeTab === 'passes' ? 'page' : undefined}
          className={`flex-1 min-w-[44px] h-12 flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f04832]/40 rounded-full ${getItemColor('passes')}`}
        >
          <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] fill-current" aria-hidden="true">
            <path d="M12 4C6.5 4 3 7.4 3 12.2v5.3A1.5 1.5 0 0 0 4.5 19h15a1.5 1.5 0 0 0 1.5-1.5v-5.3C21 7.4 17.5 4 12 4Zm1.4 12.5h-2.1v-4.7l-1.4.8-.9-1.5 2.7-1.6h1.7v7Z" />
          </svg>
          <span
            className={`text-[10.5px] font-sans leading-none whitespace-nowrap ${
              activeTab === 'passes' ? 'font-bold text-slate-900' : 'font-medium text-[#8e959e]'
            }`}
          >
            MTC Pass
          </span>
        </button>

        {/* 5. Account (User silhouette icon) */}
        <button
          type="button"
          onClick={() => onChangeTab('profile')}
          aria-current={activeTab === 'profile' ? 'page' : undefined}
          className={`flex-1 min-w-[44px] h-12 flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f04832]/40 rounded-full ${getItemColor('profile')}`}
        >
          <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] fill-current" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4.5 19.5c0-3.4 3.35-6 7.5-6s7.5 2.6 7.5 6a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1Z" />
          </svg>
          <span
            className={`text-[10.5px] font-sans leading-none whitespace-nowrap ${
              activeTab === 'profile' ? 'font-bold text-slate-900' : 'font-medium text-[#8e959e]'
            }`}
          >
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
