import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  BookmarkCheck,
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  Gift,
  HelpCircle,
  Mail,
  MapPin,
  Menu,
  MessageSquareHeart,
  PhoneCall,
  Scale,
  Sparkles,
  UserCheck,
  UserCircle2,
  X,
} from 'lucide-react';
import {
  siteConfig,
  type CustomerNotification,
  type CustomerTabKey,
} from '../config/siteConfig';
import {
  getWebsitePushOptIn,
  getWebsitePushPermission,
  isWebsitePushSupported,
  requestWebsitePushPermission,
  setWebsitePushOptIn,
} from '../utils/pushNotifications';
import { BrandLogo } from './BrandLogo';

export type NavDropdownKey = 'home' | 'services' | 'book' | 'testimonials' | 'account';
export type AccountSubTabIntent = 'appointments' | 'messages' | 'saved' | 'referrals';
export type HomeSectionId = 'overview' | 'why-choose-us' | 'current-specials' | 'loan-signings';

export interface NavigateOptions {
  section?: HomeSectionId;
  accountIntent?: AccountSubTabIntent;
  bookIntent?: 'schedule' | 'quote';
}

interface HeaderProps {
  activeTab: CustomerTabKey;
  onNavigate: (tab: CustomerTabKey, options?: NavigateOptions) => void;
  onOpenLoanSigningModal?: () => void;
  notifications: CustomerNotification[];
  activeBookingsCount: number;
  unreadMessagesCount?: number;
  onMarkAllRead: () => void;
  onClearNotifs: () => void;
  onSelectNotification: (notif: CustomerNotification) => void;
  liveBanner: { bookingId: string; title: string; sub: string } | null;
  onReviewBanner: () => void;
  onDismissBanner: () => void;
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

export function Header({
  activeTab,
  onNavigate,
  onOpenLoanSigningModal,
  notifications,
  activeBookingsCount,
  unreadMessagesCount = 0,
  onMarkAllRead,
  onClearNotifs,
  onSelectNotification,
  liveBanner,
  onReviewBanner,
  onDismissBanner,
}: HeaderProps) {
  const [openMenu, setOpenMenu] = useState<NavDropdownKey | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<NavDropdownKey | null>(null);
  const [pushPermission, setPushPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getWebsitePushPermission()
  );
  const [pushOptIn, setPushOptIn] = useState<boolean>(() => getWebsitePushOptIn());

  const handleToggleWebsitePush = async () => {
    if (!isWebsitePushSupported()) return;
    if (pushPermission !== 'granted') {
      const result = await requestWebsitePushPermission();
      setPushPermission(result);
      if (result === 'granted') {
        setWebsitePushOptIn(true);
        setPushOptIn(true);
      }
      return;
    }
    const next = !pushOptIn;
    setWebsitePushOptIn(next);
    setPushOptIn(next);
  };

  const headerRef = useRef<HTMLElement | null>(null);
  const unreadCount = notifications.filter((n) => n.unread).length;
  const { brand, navigation } = siteConfig;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setNotifOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setNotifOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const toggleMenu = (key: NavDropdownKey) => {
    setNotifOpen(false);
    setOpenMenu((prev) => (prev === key ? null : key));
  };

  const handleNavClick = (tab: CustomerTabKey, options?: NavigateOptions) => {
    setOpenMenu(null);
    setNotifOpen(false);
    setMobileMenuOpen(false);
    setMobileExpanded(null);
    onNavigate(tab, options);
  };

  const isServicesActive =
    activeTab === 'services' || activeTab === 'service-area' || activeTab === 'meet-notary';
  const isTestimonialsActive =
    activeTab === 'testimonials' || activeTab === 'faq' || activeTab === 'contact';

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 navy-enamel-bar text-on-secondary border-b-2 border-primary/50 shadow-xl"
    >
      <div className="h-1.5 enamel-red-stripe" />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 h-16 sm:h-[76px]">
          {/* LEFT: 3D Gold Medallion Emblem & Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavClick('home', { section: 'overview' })}
            className="flex items-center gap-2.5 sm:gap-3 group text-left min-w-0 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-light rounded-lg py-1 cursor-pointer"
            aria-label={`${brand.fullName} Home`}
          >
            <BrandLogo
              variant="dark-surface"
              className="h-11 w-11 sm:h-14 sm:w-14 shrink-0 transition-transform duration-150 group-hover:scale-105"
            />
            <div className="min-w-0">
              <span className="block font-slab font-bold text-[15px] sm:text-[18px] tracking-[0.12em] text-on-secondary leading-none whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] uppercase">
                Notar<span className="text-primary-light">Eez</span>{' '}
                <span className="hidden xl:inline text-[13px] font-semibold text-chrome-light tracking-[0.14em]">
                  Signing Services
                </span>
              </span>
              <span className="hidden sm:block font-editorial italic text-xs sm:text-sm text-primary-light/95 mt-1 tracking-wide">
                {brand.tagline}
              </span>
            </div>
          </button>

          {/* CENTER: 4 Main Navigation Tabs with Master Dropdown Menus */}
          <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-1.5">
            {/* 1. HOME DROPDOWN */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleMenu('home')}
                aria-expanded={openMenu === 'home'}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'home' || openMenu === 'home'
                    ? 'bg-secondary-light text-primary-light ring-1 ring-primary/45'
                    : 'text-on-secondary/85 hover:text-primary-light hover:bg-secondary-light'
                }`}
              >
                <span>{navigation.homeLabel}</span>
                <ChevronDown
                  className={`w-4 h-4 text-primary-light/80 transition-transform duration-150 ${
                    openMenu === 'home' ? 'rotate-180 text-primary-light' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {openMenu === 'home' && (
                <div
                  role="menu"
                  aria-label="Home menu"
                  className="absolute left-0 mt-2 w-64 card-chrome-enamel text-text-primary py-1.5 z-50 overflow-hidden"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNavClick('home', { section: 'overview' })}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex flex-col cursor-pointer"
                  >
                    <span className="text-sm font-bold text-text-primary">Overview</span>
                    <span className="text-xs text-text-secondary">
                      Quick booking selector &amp; mobile notary highlights
                    </span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNavClick('home', { section: 'why-choose-us' })}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex flex-col cursor-pointer"
                  >
                    <span className="text-sm font-bold text-text-primary">
                      {navigation.howItWorksLabel}
                    </span>
                    <span className="text-xs text-text-secondary">
                      Florida Chapter 117 standards &amp; mobile dispatch
                    </span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNavClick('home', { section: 'current-specials' })}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <span className="block text-sm font-bold text-text-primary">
                        We Come To You
                      </span>
                      <span className="block text-xs text-text-secondary">
                        Home, office, hospital &amp; nursing home care
                      </span>
                    </div>
                    <Sparkles className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            {/* 2. SERVICES & RATES DROPDOWN */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleMenu('services')}
                aria-expanded={openMenu === 'services'}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isServicesActive || openMenu === 'services'
                    ? 'bg-secondary-light text-primary-light ring-1 ring-primary/45'
                    : 'text-on-secondary/85 hover:text-primary-light hover:bg-secondary-light'
                }`}
              >
                <span>{navigation.servicesLabel}</span>
                <ChevronDown
                  className={`w-4 h-4 text-primary-light/80 transition-transform duration-150 ${
                    openMenu === 'services' ? 'rotate-180 text-primary-light' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {openMenu === 'services' && (
                <div
                  role="menu"
                  aria-label="Services and Rates menu"
                  className="absolute left-0 mt-2 w-76 card-chrome-enamel text-text-primary py-1.5 z-50 overflow-hidden"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNavClick('services')}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex items-center gap-3 cursor-pointer"
                  >
                    <Scale className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <div>
                      <span className="block text-sm font-bold text-text-primary">
                        Packages &amp; Statutory Rates
                      </span>
                      <span className="block text-xs text-text-secondary">
                        $10 FL acts, $30 marriages &amp; instant fee estimator
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNavClick('service-area')}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex items-center gap-3 cursor-pointer"
                  >
                    <MapPin className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <div>
                      <span className="block text-sm font-bold text-text-primary">
                        Serviceable Area
                      </span>
                      <span className="block text-xs text-text-secondary">
                        Central Florida coverage &amp; mileage travel tiers
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNavClick('meet-notary')}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex items-center gap-3 cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <div>
                      <span className="block text-sm font-bold text-text-primary">
                        Meet Your Notary
                      </span>
                      <span className="block text-xs text-text-secondary">
                        Georgina Aubain · NNA Certified · Bonded &amp; E&amp;O Insured
                      </span>
                    </div>
                  </button>
                  <div className="my-1.5 border-t border-border-theme" />
                  <div className="px-2.5 pb-1.5 pt-0.5">
                    <a
                      role="menuitem"
                      href={brand.phoneHref}
                      onClick={() => setOpenMenu(null)}
                      className="w-full text-left px-3.5 py-2.5 rounded-xl btn-enamel-red flex items-center gap-3"
                    >
                      <PhoneCall className="w-4 h-4 text-on-primary shrink-0" aria-hidden="true" />
                      <div>
                        <span className="block text-xs sm:text-sm font-extrabold text-on-primary tabular-nums">
                          {brand.phoneLabel}: {brand.phoneDisplay}
                        </span>
                        <span className="block text-[11px] font-semibold text-on-primary/80">
                          {brand.phoneSubtext}
                        </span>
                      </div>
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* 3. BOOK ONLINE DROPDOWN (Primary 24k Gold Bevel CTA) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleMenu('book')}
                aria-expanded={openMenu === 'book'}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-extrabold uppercase btn-enamel-red whitespace-nowrap shrink-0 ${
                  activeTab === 'book-now' || openMenu === 'book'
                    ? 'ring-2 ring-primary-light/70'
                    : ''
                }`}
              >
                <span>{navigation.bookNowLabel}</span>
                <ChevronDown
                  className={`w-4 h-4 text-on-primary transition-transform duration-150 ${
                    openMenu === 'book' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {openMenu === 'book' && (
                <div
                  role="menu"
                  aria-label="Book Online menu"
                  className="absolute left-0 mt-2 w-68 card-chrome-enamel text-text-primary py-1.5 z-50 overflow-hidden"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNavClick('book-now', { bookIntent: 'schedule' })}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex flex-col cursor-pointer"
                  >
                    <span className="text-sm font-bold text-text-primary">
                      Schedule Mobile Signing
                    </span>
                    <span className="text-xs text-text-secondary">
                      Choose your notarial act, location &amp; preferred time
                    </span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMenu(null);
                      setNotifOpen(false);
                      setMobileMenuOpen(false);
                      onOpenLoanSigningModal?.();
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex flex-col cursor-pointer border-y border-border-theme/70"
                  >
                    <span className="text-sm font-bold text-primary flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Request Loan Signing Quote (NNA)</span>
                    </span>
                    <span className="text-xs text-text-secondary">
                      For Title Companies, Escrow Officers, Lenders &amp; Realtors
                    </span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNavClick('contact')}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex flex-col cursor-pointer"
                  >
                    <span className="text-sm font-bold text-text-primary">
                      Request a Custom Quote / After-Hours
                    </span>
                    <span className="text-xs text-text-secondary">
                      Direct inquiry for urgent, weekend, or custom travel
                    </span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNavClick('appointments', { accountIntent: 'appointments' })}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex flex-col cursor-pointer"
                  >
                    <span className="text-sm font-bold text-text-primary">
                      Check Appointment Status
                    </span>
                    <span className="text-xs text-text-secondary">
                      Look up confirmation # or review live booking status
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* 4. REVIEWS & INFO DROPDOWN */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleMenu('testimonials')}
                aria-expanded={openMenu === 'testimonials'}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isTestimonialsActive || openMenu === 'testimonials'
                    ? 'bg-secondary-light text-primary-light ring-1 ring-primary/45'
                    : 'text-on-secondary/85 hover:text-primary-light hover:bg-secondary-light'
                }`}
              >
                <span>{navigation.testimonialsLabel}</span>
                <ChevronDown
                  className={`w-4 h-4 text-primary-light/80 transition-transform duration-150 ${
                    openMenu === 'testimonials' ? 'rotate-180 text-primary-light' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {openMenu === 'testimonials' && (
                <div
                  role="menu"
                  aria-label="Reviews and Info menu"
                  className="absolute left-0 mt-2 w-68 card-chrome-enamel text-text-primary py-1.5 z-50 overflow-hidden"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNavClick('testimonials')}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <span className="block text-sm font-bold text-text-primary">
                        Client Testimonials
                      </span>
                      <span className="block text-xs text-text-secondary">
                        Read &amp; share Central Florida signing reviews
                      </span>
                    </div>
                    <MessageSquareHeart
                      className="w-4 h-4 text-primary shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNavClick('faq')}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <span className="block text-sm font-bold text-text-primary">
                        Notary FAQ &amp; ID Guide
                      </span>
                      <span className="block text-xs text-text-secondary">
                        Florida Ch. 117 rules, IDs &amp; travel fees
                      </span>
                    </div>
                    <HelpCircle className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNavClick('contact')}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <span className="block text-sm font-bold text-text-primary">
                        Contact Georgina
                      </span>
                      <span className="block text-xs text-text-secondary">
                        Direct message, phone &amp; digital QR card
                      </span>
                    </div>
                    <Mail className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </nav>

          {/* FAR RIGHT: Alerts Bell + My Appointments Dropdown + Mobile Menu */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setNotifOpen((o) => !o);
                }}
                className="relative p-2.5 rounded-lg border border-primary/40 bg-secondary-light hover:bg-secondary-hover text-on-secondary/90 hover:text-primary-light transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-light cursor-pointer"
                aria-label="Booking and Inquiry Notifications"
                aria-expanded={notifOpen}
              >
                <Bell className="w-4 h-4 sm:w-[18px] sm:h-[18px]" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[19px] h-[19px] px-1 rounded-full bg-primary text-on-primary text-[10px] font-extrabold flex items-center justify-center shadow border border-secondary tabular-nums">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2.5 w-[calc(100vw-1.5rem)] max-w-sm sm:w-96 card-chrome-enamel text-text-primary overflow-hidden z-50">
                  <div className="navy-enamel-bar text-on-secondary px-4 py-3 flex items-center justify-between border-b-2 border-primary">
                    <div>
                      <h3 className="font-slab font-bold text-sm text-primary-light">
                        Booking &amp; Status Alerts
                      </h3>
                      <p className="text-[11px] text-chrome-light">
                        Live updates for your mobile notary signings
                      </p>
                    </div>
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="text-[11px] font-semibold text-primary-light hover:text-on-secondary underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {isWebsitePushSupported() && (
                    <div className="px-4 py-2.5 bg-surface-muted border-b border-border-theme flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {pushPermission === 'granted' && pushOptIn ? (
                          <CheckCircle2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                        ) : (
                          <BellRing className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                        )}
                        <span className="text-[11px] font-semibold text-text-primary truncate">
                          {pushPermission === 'denied'
                            ? 'Browser push blocked in settings'
                            : pushPermission === 'granted' && pushOptIn
                            ? 'Website Push Alerts Active'
                            : 'Website Push Alerts'}
                        </span>
                      </div>
                      {pushPermission !== 'denied' && (
                        <button
                          type="button"
                          onClick={handleToggleWebsitePush}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors shrink-0 cursor-pointer ${
                            pushPermission === 'granted' && pushOptIn
                              ? 'bg-success/15 text-success border border-success/30 hover:bg-success/25'
                              : 'btn-enamel-red'
                          }`}
                        >
                          {pushPermission !== 'granted'
                            ? 'Enable Push'
                            : pushOptIn
                            ? 'Mute'
                            : 'Resume'}
                        </button>
                      )}
                    </div>
                  )}

                  <div className="max-h-72 overflow-y-auto divide-y divide-border-theme">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center">
                        <p className="text-sm font-bold text-text-primary">No booking alerts yet</p>
                        <p className="text-xs text-text-secondary mt-1">
                          Once you submit a booking or inquiry, confirmation updates and status
                          changes from Georgina appear right here.
                        </p>
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onSelectNotification(n);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-surface-muted transition-colors flex items-start gap-3 cursor-pointer ${
                            n.unread ? 'bg-primary/10' : 'bg-surface'
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-text-primary truncate">
                                {n.title}
                              </span>
                              <span className="text-[10px] text-text-secondary shrink-0">
                                {formatRelativeTime(n.timestamp)}
                              </span>
                            </div>
                            <p className="text-xs text-text-secondary mt-0.5 leading-snug">
                              {n.message}
                            </p>
                            <span className="inline-block mt-1.5 text-[11px] font-bold text-primary">
                              View in My Account →
                            </span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>

                  <div className="bg-background px-4 py-2.5 border-t border-border-theme flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        handleNavClick('appointments', { accountIntent: 'appointments' })
                      }
                      className="font-bold text-text-primary hover:text-primary cursor-pointer"
                    >
                      Go to {navigation.accountLabel} →
                    </button>
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearNotifs}
                        className="text-text-secondary hover:text-text-primary font-medium cursor-pointer"
                      >
                        Clear list
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* FAR RIGHT: My Appointments / Client Hub Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleMenu('account')}
                aria-expanded={openMenu === 'account'}
                aria-haspopup="menu"
                aria-label={navigation.accountLabel}
                className={`inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'appointments' || openMenu === 'account'
                    ? 'bg-surface text-text-primary border-primary shadow-sm'
                    : 'bg-secondary-light border-primary/45 text-on-secondary hover:border-primary-light'
                }`}
              >
                <UserCircle2
                  className={`w-4 h-4 shrink-0 ${
                    activeTab === 'appointments' || openMenu === 'account'
                      ? 'text-primary'
                      : 'text-primary-light'
                  }`}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">{navigation.accountLabel}</span>
                {activeBookingsCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-primary text-on-primary text-[10px] font-extrabold leading-none tabular-nums">
                    {activeBookingsCount}
                  </span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 hidden sm:inline transition-transform duration-150 ${
                    openMenu === 'account' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {openMenu === 'account' && (
                <div
                  role="menu"
                  aria-label="My Account menu"
                  className="absolute right-0 mt-2 w-68 card-chrome-enamel text-text-primary py-1.5 z-50 overflow-hidden"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() =>
                      handleNavClick('appointments', { accountIntent: 'appointments' })
                    }
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex items-center gap-3 cursor-pointer"
                  >
                    <CalendarCheck
                      className="w-4 h-4 text-primary shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="block text-sm font-bold text-text-primary">
                        My Appointments
                      </span>
                      <span className="block text-xs text-text-secondary">
                        Track confirmation #, live status &amp; travel fees
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() =>
                      handleNavClick('appointments', { accountIntent: 'messages' })
                    }
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Mail
                        className="w-4 h-4 text-primary shrink-0"
                        aria-hidden="true"
                      />
                      <div>
                        <span className="block text-sm font-bold text-text-primary">
                          Messages
                        </span>
                        <span className="block text-xs text-text-secondary">
                          Direct 1-on-1 chat history with Georgina
                        </span>
                      </div>
                    </div>
                    {unreadMessagesCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#C62026] text-white text-[10px] font-mono font-bold shrink-0">
                        {unreadMessagesCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNavClick('appointments', { accountIntent: 'saved' })}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex items-center gap-3 cursor-pointer"
                  >
                    <BookmarkCheck
                      className="w-4 h-4 text-primary shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="block text-sm font-bold text-text-primary">
                        Saved Signing Details
                      </span>
                      <span className="block text-xs text-text-secondary">
                        Save frequent addresses &amp; document profiles for 1-tap booking
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNavClick('appointments', { accountIntent: 'referrals' })}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex items-center gap-3 cursor-pointer"
                  >
                    <Gift className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <div>
                      <span className="block text-sm font-bold text-primary">
                        Refer &amp; Earn · Get $10, Give $10
                      </span>
                      <span className="block text-xs text-text-secondary">
                        Give $10 off travel &amp; earn $10 travel credits
                      </span>
                    </div>
                  </button>

                  <div className="my-1 border-t border-border-theme" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNavClick('book-now', { bookIntent: 'schedule' })}
                    className="w-full text-left px-4 py-2.5 hover:bg-surface-muted transition-colors flex items-center gap-3 cursor-pointer"
                  >
                    <FileCheck2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <div>
                      <span className="block text-sm font-bold text-text-primary">
                        Book New Signing
                      </span>
                      <span className="block text-xs text-text-secondary">
                        Instant booking or after-hours inquiry
                      </span>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                setNotifOpen(false);
                setMobileMenuOpen((prev) => !prev);
              }}
              className="lg:hidden p-2 rounded-lg border border-primary/45 bg-secondary-light hover:bg-secondary-hover text-on-secondary transition-colors cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE DRAWER MENU */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="lg:hidden bg-secondary-light border-t border-primary/35 px-4 py-3 space-y-2 max-h-[80vh] overflow-y-auto"
        >
          {/* Mobile Home */}
          <div className="rounded-xl border border-primary/30 overflow-hidden bg-secondary/80">
            <button
              type="button"
              onClick={() => setMobileExpanded((prev) => (prev === 'home' ? null : 'home'))}
              aria-expanded={mobileExpanded === 'home'}
              className="w-full flex items-center justify-between px-4 py-3 text-sm font-bold text-on-secondary cursor-pointer"
            >
              <span>{navigation.homeLabel}</span>
              <ChevronDown
                className={`w-4 h-4 text-primary-light transition-transform ${
                  mobileExpanded === 'home' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {mobileExpanded === 'home' && (
              <div className="border-t border-primary/25 bg-secondary px-2 py-2 space-y-1">
                <button
                  type="button"
                  onClick={() => handleNavClick('home', { section: 'overview' })}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-on-secondary/85 hover:bg-secondary-light font-semibold"
                >
                  Overview
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('home', { section: 'why-choose-us' })}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-on-secondary/85 hover:bg-secondary-light font-semibold"
                >
                  {navigation.howItWorksLabel}
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('home', { section: 'current-specials' })}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-on-secondary/85 hover:bg-secondary-light font-semibold"
                >
                  We Come To You
                </button>
              </div>
            )}
          </div>

          {/* Mobile Services & Rates */}
          <div className="rounded-xl border border-primary/30 overflow-hidden bg-secondary/80">
            <button
              type="button"
              onClick={() => setMobileExpanded((prev) => (prev === 'services' ? null : 'services'))}
              aria-expanded={mobileExpanded === 'services'}
              className="w-full flex items-center justify-between px-4 py-3 text-sm font-bold text-on-secondary cursor-pointer"
            >
              <span>{navigation.servicesLabel}</span>
              <ChevronDown
                className={`w-4 h-4 text-primary-light transition-transform ${
                  mobileExpanded === 'services' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {mobileExpanded === 'services' && (
              <div className="border-t border-primary/25 bg-secondary px-2 py-2 space-y-1">
                <button
                  type="button"
                  onClick={() => handleNavClick('services')}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-on-secondary/85 hover:bg-secondary-light font-semibold"
                >
                  Packages &amp; Statutory Rates
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('service-area')}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-on-secondary/85 hover:bg-secondary-light font-semibold"
                >
                  Serviceable Area
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('meet-notary')}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-on-secondary/85 hover:bg-secondary-light font-semibold"
                >
                  Meet Your Notary
                </button>
                <a
                  href={brand.phoneHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-extrabold text-on-primary btn-enamel-red tabular-nums"
                >
                  <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {brand.phoneLabel}: {brand.phoneDisplay}
                  </span>
                </a>
              </div>
            )}
          </div>

          {/* Mobile Book Online */}
          <div className="rounded-xl border border-primary/60 overflow-hidden bg-primary/20">
            <button
              type="button"
              onClick={() => setMobileExpanded((prev) => (prev === 'book' ? null : 'book'))}
              aria-expanded={mobileExpanded === 'book'}
              className="w-full flex items-center justify-between px-4 py-3 text-sm font-extrabold text-primary-light cursor-pointer"
            >
              <span>{navigation.bookNowLabel}</span>
              <ChevronDown
                className={`w-4 h-4 text-primary-light transition-transform ${
                  mobileExpanded === 'book' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {mobileExpanded === 'book' && (
              <div className="border-t border-primary/30 bg-secondary px-2 py-2 space-y-1">
                <button
                  type="button"
                  onClick={() => handleNavClick('book-now', { bookIntent: 'schedule' })}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-on-secondary/90 hover:bg-secondary-light font-semibold"
                >
                  Schedule Mobile Signing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setMobileExpanded(null);
                    onOpenLoanSigningModal?.();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-primary-light hover:bg-secondary-light font-semibold"
                >
                  Request Loan Signing Quote (NNA)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleNavClick('appointments', { accountIntent: 'appointments' })
                  }
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-on-secondary/90 hover:bg-secondary-light font-semibold"
                >
                  My Appointments
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('appointments', { accountIntent: 'messages' })}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-on-secondary/90 hover:bg-secondary-light font-semibold flex items-center justify-between"
                >
                  <span>Messages with Georgina</span>
                  {unreadMessagesCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#C62026] text-white text-[10px] font-mono font-bold">
                      {unreadMessagesCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('appointments', { accountIntent: 'saved' })}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-on-secondary/90 hover:bg-secondary-light font-semibold"
                >
                  Saved Signing Details
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('appointments', { accountIntent: 'referrals' })}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-primary-light hover:bg-secondary-light font-semibold"
                >
                  Refer &amp; Earn · Get $10, Give $10
                </button>
              </div>
            )}
          </div>

          {/* Mobile Reviews & Info */}
          <div className="rounded-xl border border-primary/30 overflow-hidden bg-secondary/80">
            <button
              type="button"
              onClick={() =>
                setMobileExpanded((prev) => (prev === 'testimonials' ? null : 'testimonials'))
              }
              aria-expanded={mobileExpanded === 'testimonials'}
              className="w-full flex items-center justify-between px-4 py-3 text-sm font-bold text-on-secondary cursor-pointer"
            >
              <span>{navigation.testimonialsLabel}</span>
              <ChevronDown
                className={`w-4 h-4 text-primary-light transition-transform ${
                  mobileExpanded === 'testimonials' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {mobileExpanded === 'testimonials' && (
              <div className="border-t border-primary/25 bg-secondary px-2 py-2 space-y-1">
                <button
                  type="button"
                  onClick={() => handleNavClick('testimonials')}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-on-secondary/85 hover:bg-secondary-light font-semibold"
                >
                  Client Testimonials
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('faq')}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-on-secondary/85 hover:bg-secondary-light font-semibold"
                >
                  Notary FAQ &amp; ID Guide
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('contact')}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-on-secondary/85 hover:bg-secondary-light font-semibold"
                >
                  Contact Georgina
                </button>
              </div>
            )}
          </div>
        </nav>
      )}

      {/* Live Booking / Status Alert Banner */}
      {liveBanner && (
        <div className="bg-primary text-on-primary shadow-xl border-t border-primary-light/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start sm:items-center gap-3">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-secondary text-primary-light font-black text-xs shrink-0 border border-primary-light/50">
                ✓
              </span>
              <div>
                <p className="font-slab font-extrabold text-xs sm:text-sm leading-snug">
                  {liveBanner.title}
                </p>
                <p className="text-[11px] sm:text-xs text-on-primary/85 font-medium">
                  {liveBanner.sub}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                type="button"
                onClick={onReviewBanner}
                className="bg-secondary hover:bg-secondary-hover text-primary-light font-extrabold text-xs px-3.5 py-2 rounded-lg shadow transition-colors whitespace-nowrap cursor-pointer border border-primary-light/40"
              >
                View My Account →
              </button>
              <button
                type="button"
                onClick={onDismissBanner}
                className="p-1.5 rounded-lg text-on-primary/80 hover:text-on-primary hover:bg-primary-hover/30 cursor-pointer"
                aria-label="Dismiss status banner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export default Header;
