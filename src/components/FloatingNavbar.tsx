import React from 'react';
import { motion } from 'motion/react';
import { Home, User } from 'lucide-react';
import { TabType } from '../types';

interface FloatingNavbarProps {
  activeTab: TabType;
  onChangeTab: (tab: TabType) => void;
  passBadgeCount?: number;
}

interface NavItem {
  id: TabType;
  label: string;
  renderIcon: (isActive: boolean) => React.ReactNode;
  badge?: number;
}

export default function FloatingNavbar({
  activeTab,
  onChangeTab,
  passBadgeCount = 1,
}: FloatingNavbarProps) {
  const isDarkSurface = activeTab === 'passes';

  const navItems: NavItem[] = [
    {
      id: 'home',
      label: 'Home',
      renderIcon: (isActive) => (
        <Home className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[2.1]'}`} />
      ),
    },
    {
      id: 'passes',
      label: 'Passes',
      badge: passBadgeCount,
      renderIcon: (isActive) => (
        <svg
          viewBox="0 0 24 24"
          className={`w-5 h-5 fill-none stroke-current ${isActive ? 'stroke-[2.5]' : 'stroke-[2.1]'}`}
          aria-hidden="true"
        >
          <path d="M 3 10 C 3 6 6 4 12 4 C 18 4 21 6 21 10 L 21 18 C 21 19 20 20 19 20 L 5 20 C 4 20 3 19 3 18 Z" />
          <line x1="8" y1="9" x2="16" y2="9" />
        </svg>
      ),
    },
    {
      id: 'live',
      label: 'Live',
      renderIcon: (isActive) => (
        <svg
          viewBox="0 0 24 24"
          className={`w-5 h-5 fill-none stroke-current ${isActive ? 'stroke-[2.5]' : 'stroke-[2.1]'}`}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3" fill="currentColor" />
        </svg>
      ),
    },
    {
      id: 'ticket',
      label: 'Ticket',
      renderIcon: (isActive) => (
        <svg
          viewBox="0 0 24 24"
          className={`w-5 h-5 fill-none stroke-current ${isActive ? 'stroke-[2.5]' : 'stroke-[2.1]'}`}
          aria-hidden="true"
        >
          <path d="M 4 6 L 20 6 L 20 10 C 18.5 10 18.5 14 20 14 L 20 18 L 4 18 L 4 14 C 5.5 14 5.5 10 4 10 Z" />
          <line x1="9" y1="12" x2="15" y2="12" strokeDasharray="1.5 1.5" />
        </svg>
      ),
    },
    {
      id: 'profile',
      label: 'Profile',
      renderIcon: (isActive) => (
        <User className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[2.1]'}`} />
      ),
    },
  ];

  return (
    <>
      {/* Android-style floating capsule navigation bar */}
      <nav
        id="sticky-bottom-nav"
        aria-label="Primary Navigation"
        className={`absolute inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] h-16 px-2 rounded-[28px] flex items-center justify-around z-40 select-none backdrop-blur-xl border transition-colors duration-200 ${
          isDarkSurface
            ? 'bg-slate-900/90 border-white/12 shadow-[0_14px_34px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)]'
            : 'bg-white/92 border-slate-200/85 shadow-[0_12px_30px_rgba(15,23,42,0.16),0_2px_6px_rgba(15,23,42,0.06)]'
        }`}
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={item.label}
              className={`relative flex-1 min-w-[44px] h-12 flex flex-col items-center justify-center rounded-full cursor-pointer active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b30]/60 ${
                isActive
                  ? isDarkSurface
                    ? 'text-[#ff5a52]'
                    : 'text-[#ff3b30]'
                  : isDarkSurface
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {/* Material 3 sliding active pill indicator */}
              <div className="relative w-12 h-7 flex items-center justify-center">
                {isActive && (
                  <motion.span
                    layoutId="android-floating-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.7 }}
                    className={`absolute inset-0 rounded-full ${
                      isDarkSurface ? 'bg-[#ff3b30]/22' : 'bg-[#ff3b30]/12'
                    }`}
                  />
                )}
                <span className="relative z-10 flex items-center justify-center">
                  {item.renderIcon(isActive)}
                </span>

                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className="absolute -top-1 right-1 z-20 min-w-[15px] h-[15px] px-1 bg-[#df3d3d] text-white font-sans text-[8.5px] font-black leading-none rounded-full flex items-center justify-center shadow-sm ring-2 ring-current/0"
                    aria-label={`${item.badge} active`}
                  >
                    {item.badge}
                  </span>
                )}
              </div>

              <span
                className={`relative z-10 text-[10px] font-sans leading-tight whitespace-nowrap mt-0.5 ${
                  isActive ? 'font-extrabold' : 'font-semibold'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Subtle Android gesture navigation pill indicator */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 w-24 h-1 rounded-full z-40 transition-colors duration-200 ${
          isDarkSurface ? 'bg-white/25' : 'bg-slate-900/20'
        }`}
      />
    </>
  );
}
