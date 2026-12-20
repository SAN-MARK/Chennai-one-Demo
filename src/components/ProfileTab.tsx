import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, MtcPass } from '../types';
import { TicketItem } from './TicketSimulator';
import {
  FavouritesPage,
  PreferencesPage,
  TransitPreferencesPage,
  ManagePaymentsPage,
  MyRidesPage,
} from './account/AccountSubPagesPrimary';
import {
  HelpSupportPage,
  SafetyPage,
  AboutPage,
  AppLanguagePage,
} from './account/AccountSubPagesSecondary';
import {
  ArrowLeft,
  Heart,
  Sliders,
  Train,
  CreditCard,
  Send,
  MapPin,
  Headphones,
  ShieldCheck,
  Info,
  Languages,
  LogOut,
  ChevronRight,
  CheckCircle2,
  X,
} from 'lucide-react';

type AccountSubView =
  | null
  | 'favourites'
  | 'preferences'
  | 'transit'
  | 'payments'
  | 'rides'
  | 'help'
  | 'safety'
  | 'about'
  | 'language';

interface ProfileTabProps {
  user: UserProfile;
  onUserUpdate: (updatedUser: UserProfile) => void;
  pass: MtcPass;
  onPassUpdate: (updatedPass: MtcPass) => void;
  tickets?: TicketItem[];
  onSelectTicket?: (ticket: TicketItem) => void;
  onLogout?: () => void;
  onBack?: () => void;
  onOverlayChange?: (isOpen: boolean) => void;
}

export default function ProfileTab({
  user,
  onUserUpdate,
  pass,
  onPassUpdate,
  tickets = [],
  onSelectTicket,
  onLogout,
  onBack,
  onOverlayChange,
}: ProfileTabProps) {
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showLogoutSheet, setShowLogoutSheet] = useState(false);
  const [activeSubView, setActiveSubView] = useState<AccountSubView>(null);
  const [editName, setEditName] = useState(user.name);
  const [editEmail, setEditEmail] = useState(user.email);
  const [editPhone, setEditPhone] = useState(user.phone);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    onOverlayChange?.(Boolean(activeSubView || showLogoutSheet));
    return () => onOverlayChange?.(false);
  }, [activeSubView, showLogoutSheet, onOverlayChange]);

  const initialLetter = user.name ? user.name.trim().charAt(0).toUpperCase() : 'S';

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2600);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUserUpdate({
      ...user,
      name: editName,
      email: editEmail,
      phone: editPhone,
    });
    onPassUpdate({
      ...pass,
      name: editName,
    });
    setShowEditProfileModal(false);
    triggerToast('Profile details updated successfully');
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: 'Chennai One',
          text: 'Download Chennai One for MTC Bus, Metro, and Train travel in Chennai!',
          url: window.location.href,
        })
        .catch(() => triggerToast('Share link copied to clipboard'));
    } else {
      navigator.clipboard?.writeText(window.location.href).catch(() => {});
      triggerToast('Share link copied to clipboard');
    }
  };

  return (
    <div className="relative flex flex-col min-h-full bg-[#f8f9fa] text-slate-800 font-sans select-none">
      {/* Toast popup */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="absolute top-3 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-xl z-50 flex items-center gap-2 whitespace-nowrap"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Account Menu */}
      <div className="p-4 pb-28">
        {/* Top Header Row with Back Button */}
        <div className="flex items-center mb-5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="w-10 h-10 rounded-full bg-white border border-slate-200/80 shadow-xs flex items-center justify-center text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* User Header Section */}
        <div className="flex items-center gap-4 mb-6 px-1">
          <div className="w-16 h-16 rounded-full bg-[#ff3b30] text-white flex items-center justify-center font-bold text-2xl shadow-md shrink-0">
            {initialLetter}
          </div>

          <div className="min-w-0">
            <h2 className="text-xl font-black text-slate-900 tracking-tight leading-tight uppercase truncate">
              {user.name || 'SANJEEV'}
            </h2>
            <p className="text-sm text-slate-500 font-medium mt-0.5 truncate">
              {user.email || 'iamheresanjeev@gmail.com'}
            </p>
            <button
              type="button"
              onClick={() => setShowEditProfileModal(true)}
              className="text-sm font-bold text-[#007aff] mt-1 block hover:underline cursor-pointer bg-transparent p-0 border-none outline-none"
            >
              View Profile
            </button>
          </div>
        </div>

        {/* Group 1 Card */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-2xs divide-y divide-slate-100 mb-4 overflow-hidden">
          <button
            type="button"
            onClick={() => setActiveSubView('favourites')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Heart className="w-5 h-5 text-slate-800 fill-slate-800/20" />
              <span className="text-sm font-bold text-slate-800">Favourites</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setActiveSubView('preferences')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Sliders className="w-5 h-5 text-slate-800" />
              <span className="text-sm font-bold text-slate-800">Preferences</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setActiveSubView('transit')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Train className="w-5 h-5 text-slate-800" />
              <span className="text-sm font-bold text-slate-800">Transit Preferences</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setActiveSubView('payments')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <CreditCard className="w-5 h-5 text-slate-800" />
              <span className="text-sm font-bold text-slate-800">Payment Management</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        {/* Group 2 Card */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-2xs divide-y divide-slate-100 mb-4 overflow-hidden">
          <button
            type="button"
            onClick={handleShare}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Send className="w-5 h-5 text-slate-800" />
              <span className="text-sm font-bold text-slate-800">Share with Friends</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setActiveSubView('rides')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-slate-800" />
              <span className="text-sm font-bold text-slate-800">My Rides</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setActiveSubView('help')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Headphones className="w-5 h-5 text-slate-800" />
              <span className="text-sm font-bold text-slate-800">Help and Support</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setActiveSubView('safety')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-slate-800" />
              <span className="text-sm font-bold text-slate-800">Safety</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        {/* Group 3 Card */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-2xs divide-y divide-slate-100 mb-4 overflow-hidden">
          <button
            type="button"
            onClick={() => setActiveSubView('about')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Info className="w-5 h-5 text-slate-800" />
              <span className="text-sm font-bold text-slate-800">About Us</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setActiveSubView('language')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Languages className="w-5 h-5 text-slate-800" />
              <span className="text-sm font-bold text-slate-800">App Language</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setShowLogoutSheet(true)}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-rose-50 transition-colors text-left cursor-pointer text-rose-600"
          >
            <div className="flex items-center gap-3">
              <LogOut className="w-5 h-5 text-rose-600" />
              <span className="text-sm font-bold text-rose-600">Logout</span>
            </div>
            <ChevronRight className="w-4 h-4 text-rose-400" />
          </button>
        </div>
      </div>

      {/* Sub-page Slide-Over Overlay (all 9 new Account pages) */}
      <AnimatePresence>
        {activeSubView && (
          <motion.div
            key={activeSubView}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            className="absolute inset-0 z-[45] bg-[#fafafa] overflow-y-auto no-scrollbar"
          >
            {activeSubView === 'favourites' && (
              <FavouritesPage onBack={() => setActiveSubView(null)} onToast={triggerToast} />
            )}
            {activeSubView === 'preferences' && (
              <PreferencesPage onBack={() => setActiveSubView(null)} onToast={triggerToast} />
            )}
            {activeSubView === 'transit' && (
              <TransitPreferencesPage onBack={() => setActiveSubView(null)} onToast={triggerToast} />
            )}
            {activeSubView === 'payments' && (
              <ManagePaymentsPage onBack={() => setActiveSubView(null)} onToast={triggerToast} />
            )}
            {activeSubView === 'rides' && (
              <MyRidesPage
                onBack={() => setActiveSubView(null)}
                tickets={tickets}
                onSelectTicket={onSelectTicket}
              />
            )}
            {activeSubView === 'help' && (
              <HelpSupportPage onBack={() => setActiveSubView(null)} onToast={triggerToast} />
            )}
            {activeSubView === 'safety' && (
              <SafetyPage onBack={() => setActiveSubView(null)} onToast={triggerToast} />
            )}
            {activeSubView === 'about' && (
              <AboutPage onBack={() => setActiveSubView(null)} onToast={triggerToast} />
            )}
            {activeSubView === 'language' && (
              <AppLanguagePage onBack={() => setActiveSubView(null)} onToast={triggerToast} />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 10. Logout Confirmation Bottom Sheet (exact match of screenshot) */}
      <AnimatePresence>
        {showLogoutSheet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowLogoutSheet(false)}
            className="absolute inset-0 z-50 bg-black/55 flex items-end justify-center"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[480px] bg-white rounded-t-[28px] px-5 pt-6 pb-8 text-center space-y-5 shadow-2xl"
            >
              <div className="space-y-2.5">
                <h3 className="text-[19px] font-bold text-slate-900">Logout</h3>
                <p className="text-[16px] font-semibold text-slate-900">
                  Are you sure you want to logout?
                </p>
              </div>

              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowLogoutSheet(false);
                    onLogout?.();
                  }}
                  className="w-full h-[50px] rounded-[14px] bg-[#ea4b51] hover:bg-[#dc3c42] text-white font-bold text-[15.5px] active:scale-[0.98] transition-all cursor-pointer"
                >
                  Logout
                </button>
                <button
                  type="button"
                  onClick={() => setShowLogoutSheet(false)}
                  className="w-full h-[50px] rounded-[14px] bg-white hover:bg-slate-50 border border-slate-200 text-slate-900 font-bold text-[15.5px] active:scale-[0.98] transition-all cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* View/Edit Profile Modal */}
      {showEditProfileModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-5 w-full max-w-sm space-y-4 text-slate-900 shadow-2xl">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">User Profile Details</h3>
              <button
                type="button"
                onClick={() => setShowEditProfileModal(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Full Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#007aff]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Email Address</label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#007aff]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mobile Number</label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#007aff]"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditProfileModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#007aff] text-white font-bold hover:bg-blue-600 shadow-sm cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
