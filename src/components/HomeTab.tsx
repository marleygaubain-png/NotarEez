import React, { useState, type FormEvent } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  Briefcase,
  Building,
  CalendarCheck,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileSpreadsheet,
  Heart,
  Home,
  Info,
  MapPin,
  Milestone,
  Phone,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  siteConfig,
  type BookingPrefill,
  type ClientReview,
  type CustomerTabKey,
  type StepIconKey,
} from '../config/siteConfig';
import type { NavigateOptions } from './Header';
import { BrandLogo } from './BrandLogo';
import { TestimonialsSection, type ReviewDraftInput } from './TestimonialsTab';

interface HomeTabProps {
  reviews: ClientReview[];
  onSubmitReview: (input: ReviewDraftInput) => Promise<void>;
  onQuickSchedule: (prefill: BookingPrefill) => void;
  onQuickBookService: (serviceId: string) => void;
  onOpenLoanSigningModal: () => void;
  onNavigate: (tab: CustomerTabKey, options?: NavigateOptions) => void;
}

function renderStepIcon(icon: StepIconKey) {
  switch (icon) {
    case 'award':
      return <Award className="w-7 h-7 text-primary-light" aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className="w-7 h-7 text-primary-light" aria-hidden="true" />;
    case 'map-pin':
      return <MapPin className="w-7 h-7 text-primary-light" aria-hidden="true" />;
    case 'scale':
      return <Scale className="w-7 h-7 text-primary-light" aria-hidden="true" />;
    case 'clock':
      return <Clock className="w-7 h-7 text-primary-light" aria-hidden="true" />;
    default:
      return <CalendarCheck className="w-7 h-7 text-primary-light" aria-hidden="true" />;
  }
}

export function HomeTab({
  reviews,
  onSubmitReview,
  onQuickSchedule,
  onQuickBookService,
  onOpenLoanSigningModal,
  onNavigate,
}: HomeTabProps) {
  const { brand, hero, copy, serviceArea, navigation, services, travelOptions } = siteConfig;

  const [signingMode, setSigningMode] = useState<'standard' | 'special' | 'loan'>('standard');
  const [serviceId, setServiceId] = useState<string>(services[0].id);
  const [quantity, setQuantity] = useState<number>(1);
  const [locationType, setLocationType] = useState<string>('home');
  const [cityHint, setCityHint] = useState<string>('');

  const handleModeSwitch = (mode: 'standard' | 'special' | 'loan') => {
    setSigningMode(mode);
    if (mode === 'special') {
      setServiceId('marriage');
    } else if (mode === 'standard' && serviceId === 'marriage') {
      setServiceId('acknowledgment');
    }
  };

  const handleWidgetSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (signingMode === 'loan') {
      onOpenLoanSigningModal();
      return;
    }
    onQuickSchedule({
      serviceId,
      quantity,
      locationType,
      city: cityHint.trim(),
    });
  };

  return (
    <div className="tab-panel-active">
      {/* ==================== 1. HERO + QUICK SIGNING SELECTOR WIDGET ==================== */}
      <section id="overview" className="relative hero-bg text-on-secondary overflow-hidden">
        {/* Subtle Architectural Art Deco Corner Filigree */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <svg
            className="absolute top-6 left-6 w-20 h-20 text-primary-light/20 hidden sm:block"
            viewBox="0 0 80 80"
            fill="none"
          >
            <path d="M2 78V2H78" stroke="currentColor" strokeWidth="1" />
            <path d="M10 66V10H66" stroke="currentColor" strokeWidth="1" strokeOpacity="0.6" />
            <polygon points="10,10 18,10 10,18" fill="currentColor" fillOpacity="0.35" />
          </svg>
          <svg
            className="absolute top-6 right-6 w-20 h-20 text-primary-light/20 hidden sm:block"
            viewBox="0 0 80 80"
            fill="none"
          >
            <path d="M78 78V2H2" stroke="currentColor" strokeWidth="1" />
            <path d="M70 66V10H14" stroke="currentColor" strokeWidth="1" strokeOpacity="0.6" />
            <polygon points="70,10 62,10 70,18" fill="currentColor" fillOpacity="0.35" />
          </svg>
          <div className="absolute -bottom-24 left-1/3 w-[620px] h-[240px] bg-primary/10 blur-3xl rounded-full" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Copy, 3D Gold Medallion & Primary CTAs */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
                <BrandLogo
                  variant="hero"
                  className="h-24 w-24 sm:h-28 sm:w-28 lg:h-32 lg:w-32 shrink-0"
                />
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {hero.trustBadges.map((badge, idx) => (
                      <span
                        key={badge}
                        className="badge-navy-chrome inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] sm:text-xs"
                      >
                        {idx === 0 ? (
                          <Scale className="w-3.5 h-3.5 text-primary-light" aria-hidden="true" />
                        ) : badge.toLowerCase().includes('nna') ? (
                          <Award className="w-3.5 h-3.5 text-primary-light" aria-hidden="true" />
                        ) : (
                          <ShieldCheck
                            className="w-3.5 h-3.5 text-primary-light"
                            aria-hidden="true"
                          />
                        )}
                        {badge}
                      </span>
                    ))}
                  </div>
                  <p className="font-condensed text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-chrome-light">
                    {serviceArea.publicRegionLabel} · {brand.leadNotaryName}, Owner &amp; Notary
                  </p>
                </div>
              </div>

              <h1 className="font-slab text-3xl sm:text-5xl lg:text-[48px] font-bold tracking-tight leading-[1.1] text-on-secondary text-balance drop-shadow-[0_2px_6px_rgba(5,12,26,0.75)]">
                {hero.headlinePrimary}{' '}
                <span className="heading-gold-foil block sm:inline mt-1 sm:mt-0">
                  {hero.headlineAccent}
                </span>
              </h1>

              <p className="font-editorial italic text-xl sm:text-2xl text-primary-light leading-snug">
                “{brand.signatureQuote}”
              </p>

              <p className="text-sm sm:text-base text-chrome-light max-w-2xl leading-relaxed">
                Commissioned, bonded, and insured Florida Mobile Notary Public delivering seamless,
                legally compliant signings right at your home, office, hospital room, or nursing
                home across Central Florida.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('book-now', { bookIntent: 'schedule' })}
                  className="inline-flex items-center justify-center gap-2 btn-enamel-red uppercase text-xs sm:text-sm px-6 py-3.5 rounded-xl"
                >
                  <CalendarCheck className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                  <span>{navigation.primaryCtaLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="inline-flex items-center justify-center gap-2 btn-chrome-outline font-bold text-xs sm:text-sm uppercase tracking-wider px-5 py-3.5 rounded-xl"
                >
                  <span>{navigation.secondaryCtaLabel}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <a
                  href={brand.phoneHref}
                  className="inline-flex items-center justify-center gap-2 btn-chrome-outline font-mono font-bold text-xs sm:text-sm px-5 py-3.5 rounded-xl tabular-nums"
                >
                  <Phone className="w-4 h-4 text-primary-light" aria-hidden="true" />
                  <span>{brand.phoneDisplay}</span>
                </a>
              </div>

              {/* Clean 3-Column Proof Strip */}
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-primary/30 max-w-xl">
                {hero.proofStats.map((stat) => (
                  <div key={stat.label}>
                    <p className="font-slab text-xl sm:text-2xl font-bold text-primary-light tabular-nums">
                      {stat.value}
                    </p>
                    <p className="font-condensed text-[11px] sm:text-xs uppercase tracking-wider text-chrome-light mt-0.5">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Interactive Quick Signing Selector Widget (Master 3D Card) */}
            <div className="lg:col-span-5">
              <div className="card-chrome-enamel text-text-primary overflow-hidden">
                <div className="navy-enamel-bar text-on-secondary px-6 py-4 border-b-2 border-primary flex items-center justify-between gap-3">
                  <div>
                    <p className="font-condensed text-[11px] font-bold uppercase tracking-[0.16em] text-primary-light">
                      Quick Signing &amp; Service Selector
                    </p>
                    <h2 className="font-slab text-xl font-bold mt-0.5 tracking-wide text-on-secondary">
                      Schedule Your Notary
                    </h2>
                  </div>
                  <FileCheck2 className="w-7 h-7 text-primary-light shrink-0" aria-hidden="true" />
                </div>

                <form onSubmit={handleWidgetSubmit} className="p-6 space-y-4">
                  {/* Signing Category Tabs */}
                  <div
                    role="tablist"
                    aria-label="Signing category"
                    className="grid grid-cols-3 gap-1 bg-surface-muted p-1 rounded-xl border border-border-theme"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={signingMode === 'standard'}
                      onClick={() => handleModeSwitch('standard')}
                      className={`flex items-center justify-center gap-1 py-2.5 px-1.5 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                        signingMode === 'standard'
                          ? 'bg-secondary text-primary-light shadow-sm border border-primary/40'
                          : 'text-text-secondary hover:text-text-primary hover:bg-surface/70'
                      }`}
                    >
                      <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Act ($10)</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={signingMode === 'special'}
                      onClick={() => handleModeSwitch('special')}
                      className={`flex items-center justify-center gap-1 py-2.5 px-1.5 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                        signingMode === 'special'
                          ? 'bg-secondary text-primary-light shadow-sm border border-primary/40'
                          : 'text-text-secondary hover:text-text-primary hover:bg-surface/70'
                      }`}
                    >
                      <Heart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Marriage ($30)</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={signingMode === 'loan'}
                      onClick={() => handleModeSwitch('loan')}
                      className={`flex items-center justify-center gap-1 py-2.5 px-1.5 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                        signingMode === 'loan'
                          ? 'bg-secondary text-primary-light shadow-sm border border-primary/40'
                          : 'text-text-secondary hover:text-text-primary hover:bg-surface/70'
                      }`}
                    >
                      <Briefcase className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Loan (NNA)</span>
                    </button>
                  </div>

                  {signingMode === 'loan' ? (
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl bg-surface-muted border border-border-theme space-y-2">
                        <div className="flex items-center gap-2 text-primary font-extrabold text-xs uppercase tracking-wider">
                          <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>NNA Certified Closing Packages</span>
                        </div>
                        <p className="text-xs text-text-secondary leading-relaxed">
                          Title companies, escrow officers, lenders, and Realtors receive dedicated
                          closing package quotes—including dual-tray e-doc printing, scan-backs, and
                          same-day FedEx/UPS courier drops.
                        </p>
                        <ul className="text-[11px] font-semibold text-secondary space-y-1 pt-1">
                          <li>• Buyer &amp; Seller Closings · Refinances</li>
                          <li>• HELOCs · Reverse Mortgages · Loan Mods</li>
                        </ul>
                      </div>

                      <button
                        type="submit"
                        className="w-full inline-flex items-center justify-center gap-2 btn-enamel-red uppercase text-xs sm:text-sm py-3.5 px-5 rounded-xl min-h-[46px]"
                      >
                        <Briefcase className="w-4 h-4" aria-hidden="true" />
                        <span>Request a Loan Signing Quote</span>
                      </button>

                      <p className="text-[11px] text-text-secondary text-center leading-snug">
                        Loan signings are quoted separately from standard $10/act bookings.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Select Notarial Service */}
                      <div>
                        <label
                          htmlFor="hero-service-select"
                          className="block text-xs font-extrabold uppercase tracking-wide text-text-secondary mb-1"
                        >
                          Select Florida Notarial Service
                        </label>
                        <select
                          id="hero-service-select"
                          value={serviceId}
                          onChange={(e) => {
                            setServiceId(e.target.value);
                            setSigningMode(e.target.value === 'marriage' ? 'special' : 'standard');
                          }}
                          className="input-vellum w-full px-3.5 py-2.5 text-sm font-semibold min-h-[44px]"
                        >
                          {services.map((srv) => (
                            <option key={srv.id} value={srv.id}>
                              {srv.name} — ${srv.fee} ({srv.feeLabel})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Quantity & Venue Type */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="hero-act-qty"
                            className="block text-xs font-extrabold uppercase tracking-wide text-text-secondary mb-1"
                          >
                            Number of Acts
                          </label>
                          <input
                            id="hero-act-qty"
                            type="number"
                            min={1}
                            max={25}
                            value={quantity}
                            onChange={(e) =>
                              setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))
                            }
                            className="input-vellum w-full px-3.5 py-2.5 text-sm font-mono font-bold tabular-nums min-h-[44px]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="hero-venue-select"
                            className="block text-xs font-extrabold uppercase tracking-wide text-text-secondary mb-1"
                          >
                            Signing Location
                          </label>
                          <select
                            id="hero-venue-select"
                            value={locationType}
                            onChange={(e) => setLocationType(e.target.value)}
                            className="input-vellum w-full px-3 py-2.5 text-sm font-semibold min-h-[44px]"
                          >
                            {travelOptions.map((loc) => (
                              <option key={loc.id} value={loc.id}>
                                {loc.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* City / ZIP Hint */}
                      <div>
                        <label
                          htmlFor="hero-location-hint"
                          className="block text-xs font-extrabold uppercase tracking-wide text-text-secondary mb-1"
                        >
                          Central Florida City{' '}
                          <span className="font-normal text-text-secondary">(Optional)</span>
                        </label>
                        <input
                          id="hero-location-hint"
                          type="text"
                          value={cityHint}
                          onChange={(e) => setCityHint(e.target.value)}
                          placeholder="e.g., Orlando, Kissimmee, Eagle Lake, Winter Park"
                          className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full inline-flex items-center justify-center gap-2 btn-enamel-red uppercase text-xs sm:text-sm py-3.5 px-5 rounded-xl min-h-[46px]"
                      >
                        <span>Continue to {navigation.bookNowLabel}</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <p className="text-[11px] text-text-secondary text-center leading-snug">
                        Florida Chapter 117 statutory rates. Mileage-based travel quotes from Eagle Lake, FL
                        confirmed via email and website push notifications.
                      </p>
                    </>
                  )}
                </form>
              </div>
            </div>
          </div>
        </div>
        <div className="chrome-divider" />
      </section>

      {/* ==================== 2. CORE MOBILE NOTARY SERVICES & STARTING RATES ==================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="font-condensed text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-primary">
              Florida Chapter 117 Statutory Fee Menu
            </p>
            <h2 className="font-slab text-2xl sm:text-3xl font-black heading-embossed-navy mt-1">
              Core Mobile Notary Services &amp; Starting Rates
            </h2>
            <p className="text-sm text-text-secondary mt-1.5 max-w-2xl">
              NotarEez Signing Services charges standard Florida statutory rates for notarization,
              paired with transparent, mileage-based mobile travel convenience fees.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="inline-flex items-center gap-1.5 text-sm font-extrabold text-primary hover:text-primary-hover self-start md:self-auto cursor-pointer"
          >
            <span>Open Full Fee List &amp; Estimator</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {siteConfig.packages.map((pkg) => (
            <article
              key={pkg.id}
              className={`${
                pkg.popular ? 'card-chrome-enamel-featured' : 'card-chrome-enamel'
              } flex flex-col justify-between overflow-hidden`}
            >
              <div>
                <div
                  className={
                    pkg.popular
                      ? 'navy-enamel-bar text-on-secondary px-5 py-3 flex items-center justify-between border-b-2 border-primary'
                      : 'bg-surface-muted text-text-primary px-5 py-3 flex items-center justify-between border-b border-border-theme'
                  }
                >
                  <span
                    className={`font-condensed text-[11px] font-bold uppercase tracking-[0.12em] ${
                      pkg.popular ? 'text-primary-light' : 'text-primary'
                    }`}
                  >
                    {pkg.badgeText}
                  </span>
                  {pkg.serviceId === 'marriage' ? (
                    <Heart
                      className={`w-4 h-4 ${pkg.popular ? 'text-primary-light' : 'text-primary'}`}
                      aria-hidden="true"
                    />
                  ) : (
                    <Scale
                      className={`w-4 h-4 ${pkg.popular ? 'text-primary-light' : 'text-primary'}`}
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div className="p-5 space-y-3">
                  <h3 className="font-slab text-lg font-bold text-text-primary leading-snug">
                    {pkg.name}
                  </h3>
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={`font-slab text-3xl font-black tabular-nums ${
                        pkg.popular ? 'heading-embossed-red' : 'text-text-primary'
                      }`}
                    >
                      ${pkg.price}
                    </span>
                    <span className="text-xs font-semibold text-text-secondary">
                      {pkg.priceSubtext}
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-text-secondary pt-1">
                    {pkg.features.slice(0, 3).map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="p-5 pt-0">
                <button
                  type="button"
                  onClick={() => onQuickBookService(pkg.serviceId)}
                  className={`w-full py-3 px-4 rounded-xl uppercase text-xs ${
                    pkg.popular ? 'btn-enamel-red' : 'btn-enamel-navy'
                  }`}
                >
                  Book Now
                </button>
              </div>
            </article>
          ))}

          {/* 4th Card: Transparent Mobile Travel Tiers */}
          <article className="card-chrome-enamel flex flex-col justify-between overflow-hidden">
            <div>
              <div className="bg-surface-muted text-text-primary px-5 py-3 flex items-center justify-between border-b border-border-theme">
                <span className="font-condensed text-[11px] font-bold uppercase tracking-[0.12em] text-primary">
                  Distance-Based Dispatch
                </span>
                <Milestone className="w-4 h-4 text-primary" aria-hidden="true" />
              </div>
              <div className="p-5 space-y-3">
                <h3 className="font-slab text-lg font-bold text-text-primary leading-snug">
                  Mobile Travel Tiers
                </h3>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-slab text-3xl font-black text-text-primary tabular-nums">
                    $25
                  </span>
                  <span className="text-xs font-semibold text-text-secondary">
                    starting (0–10 mi)
                  </span>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Automatically calculated by driving mileage from our Eagle Lake, FL dispatch area
                  using clear, upfront distance tiers.
                </p>
              </div>
            </div>
            <div className="p-5 pt-0">
              <button
                type="button"
                onClick={() => onNavigate('service-area')}
                className="w-full py-3 px-4 rounded-xl uppercase text-xs btn-enamel-navy"
              >
                Check Travel Tiers
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* ==================== 2B. LOAN SIGNING & REAL ESTATE CLOSINGS (NNA CERTIFIED) ==================== */}
      <section id="loan-signings" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 sm:pb-16 scroll-mt-20">
        <div className="card-chrome-enamel-featured rounded-2xl overflow-hidden">
          <div className="navy-enamel-bar px-6 sm:px-8 py-4 border-b-2 border-primary flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5 text-primary-light shrink-0" aria-hidden="true" />
              <span className="font-condensed text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-primary-light">
                NNA Certified &amp; Background Screened Notary Signing Agent
              </span>
            </div>
            <span className="badge-navy-chrome px-3 py-1 rounded-full text-[11px]">
              Title · Escrow · Lenders · Realtors
            </span>
          </div>

          <div className="p-6 sm:p-8 lg:p-10 grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-slab text-2xl sm:text-3xl font-black heading-embossed-navy leading-tight">
                Loan Signing &amp; Real Estate Closings
              </h2>
              <p className="text-sm sm:text-base text-text-secondary leading-relaxed">
                As an <strong className="text-text-primary">NNA Certified &amp; Background Screened Notary Signing Agent</strong>,
                Georgina delivers accurate, error-free, and punctual real estate closings across Central Florida—complete with
                dual-tray e-doc printing, prompt scan-backs, and same-day FedEx/UPS courier drops.
              </p>

              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                {[
                  {
                    title: 'Buyer & Seller Closings',
                    desc: 'Complete purchase & seller closing packages handled smoothly at home, title office, or lender desk.',
                  },
                  {
                    title: 'Mortgage Refinances',
                    desc: 'Precision execution on rate-term and cash-out refinance packages with prompt scan-back turnaround.',
                  },
                  {
                    title: 'HELOCs (Home Equity Lines)',
                    desc: 'Clear borrower guidance through Home Equity Line of Credit closing packets and disclosures.',
                  },
                  {
                    title: 'Reverse Mortgages & Loan Mods',
                    desc: 'Patient, respectful signings for HECM reverse mortgages and lender loan modification agreements.',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="p-3.5 rounded-xl bg-surface-muted/85 border border-border-theme space-y-1"
                  >
                    <div className="flex items-center gap-2 font-slab text-sm font-bold text-text-primary">
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                      <span>{item.title}</span>
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-xl bg-warning-surface border border-warning-border flex items-start gap-2.5 text-xs text-warning-ink">
                <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed font-medium">
                  As a Notary Signing Agent, I guide signers through loan documents but do not provide legal advice or explain loan terms.
                </p>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="card-navy-enamel rounded-2xl p-6 sm:p-7 text-on-secondary space-y-4 border border-primary/50">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-primary/20 border border-primary/50 flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-5 h-5 text-primary-light" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-condensed text-[11px] uppercase tracking-[0.16em] text-primary-light font-bold">
                      Dedicated Closing Desk
                    </p>
                    <h3 className="font-slab text-lg font-bold text-on-secondary">
                      Custom Closing Package Quote
                    </h3>
                  </div>
                </div>

                <p className="text-xs text-chrome-light leading-relaxed">
                  Loan signing packages are priced separately from standard $10/act general notary bookings based on package size,
                  e-doc printing, scan-backs, and courier drop requirements.
                </p>

                <ul className="space-y-1.5 text-xs text-on-secondary">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary-light shrink-0" aria-hidden="true" />
                    <span>Dual-Tray Laser E-Doc Printing Available</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary-light shrink-0" aria-hidden="true" />
                    <span>High-Speed Document Scan-Backs Included on Request</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary-light shrink-0" aria-hidden="true" />
                    <span>Same-Day FedEx / UPS Courier Drops</span>
                  </li>
                </ul>

                <button
                  type="button"
                  onClick={onOpenLoanSigningModal}
                  className="w-full btn-enamel-red py-3.5 px-5 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Briefcase className="w-4 h-4" aria-hidden="true" />
                  <span>Request a Loan Signing Quote</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 3. HOW IT WORKS / WHY CHOOSE NOTAREEZ ==================== */}
      <section id="why-choose-us" className="hero-bg text-on-secondary scroll-mt-20">
        <div className="chrome-divider" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="max-w-2xl mb-10">
            <p className="font-condensed text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-primary-light">
              {copy.howItWorksEyebrow}
            </p>
            <h2 className="font-slab text-2xl sm:text-3xl font-bold text-on-secondary mt-1 drop-shadow-[0_2px_4px_rgba(5,12,26,0.5)]">
              {copy.howItWorksTitle}
            </h2>
            <p className="text-sm text-chrome-light mt-2 leading-relaxed">
              {copy.howItWorksSubtitle}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {copy.howItWorksSteps.map((step) => (
              <div key={step.title} className="card-navy-enamel p-6 space-y-3">
                <div className="flex items-center justify-between">
                  {renderStepIcon(step.icon)}
                  <span className="font-slab text-xs font-bold tracking-[0.18em] text-primary-light/80">
                    {step.number}
                  </span>
                </div>
                <h3 className="font-slab text-base font-bold text-on-secondary">
                  {step.title}
                </h3>
                <p className="text-xs text-chrome-light leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('service-area')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl btn-chrome-outline text-xs sm:text-sm font-bold"
            >
              <MapPin className="w-4 h-4 text-primary-light" aria-hidden="true" />
              <span>Check Your Central Florida City &amp; Travel Bracket</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('meet-notary')}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-primary-light hover:text-on-secondary underline underline-offset-4 cursor-pointer"
            >
              <span>Meet {brand.leadNotaryName}, Owner &amp; Notary →</span>
            </button>
          </div>
        </div>
        <div className="chrome-divider" />
      </section>

      {/* ==================== 4. WE COME TO YOU — MOBILE SIGNING VENUES ==================== */}
      <section
        id="current-specials"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 scroll-mt-20"
      >
        <div className="mb-8">
          <p className="font-condensed text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-primary">
            Mobile Dispatch Venues
          </p>
          <h2 className="font-slab text-2xl sm:text-3xl font-black heading-embossed-navy mt-1">
            We Come To You Across Central Florida
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="card-chrome-enamel p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-secondary border border-primary/50 text-primary-light flex items-center justify-center shadow-sm">
                <Home className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="font-condensed text-xs font-bold uppercase tracking-[0.14em] text-primary">
                Home &amp; Corporate Office
              </p>
              <h3 className="font-slab text-xl font-bold text-text-primary">
                Living Room or Conference Table
              </h3>
              <p className="text-sm text-text-secondary leading-relaxed">
                Handle estate documents, deeds, travel consents, and business contracts at your
                kitchen table or office desk without leaving your schedule.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onQuickSchedule({ locationType: 'home' })}
              className="inline-flex items-center gap-1.5 text-sm font-extrabold text-primary hover:text-primary-hover cursor-pointer"
            >
              <span>Book Home or Office Signing</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="card-chrome-enamel p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-secondary border border-primary/50 text-primary-light flex items-center justify-center shadow-sm">
                <Activity className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="font-condensed text-xs font-bold uppercase tracking-[0.14em] text-primary">
                Hospital &amp; Nursing Homes
              </p>
              <h3 className="font-slab text-xl font-bold text-text-primary">
                Compassionate Bedside Notarization
              </h3>
              <p className="text-sm text-text-secondary leading-relaxed">
                Treating patients and seniors with patience, dignity, and clear guidance when urgent
                Powers of Attorney or medical directives matter most.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onQuickSchedule({ locationType: 'hospital' })}
              className="inline-flex items-center gap-1.5 text-sm font-extrabold text-primary hover:text-primary-hover cursor-pointer"
            >
              <span>Schedule Bedside Signing</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="card-chrome-enamel p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-secondary border border-primary/50 text-primary-light flex items-center justify-center shadow-sm">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="font-condensed text-xs font-bold uppercase tracking-[0.14em] text-primary">
                Same-Day &amp; After-Hours
              </p>
              <h3 className="font-slab text-xl font-bold text-text-primary">
                Email &amp; Push Follow-Up &amp; Custom Quotes
              </h3>
              <p className="text-sm text-text-secondary leading-relaxed">
                Need an evening, weekend, or urgent signing? Submit an inquiry with your client
                login and Georgina follows up directly via email and website push notifications to
                confirm timing and your exact travel quote.
              </p>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex items-center gap-1.5 text-sm font-extrabold text-primary hover:text-primary-hover cursor-pointer"
              >
                <span>Send Direct Inquiry</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-text-secondary">
                <Building className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                <Users className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                All 4 Venues
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 5. COMPACT TESTIMONIALS PREVIEW ==================== */}
      <section className="bg-surface-muted/65 border-t-2 border-border-theme">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <TestimonialsSection
            reviews={reviews}
            onSubmitReview={onSubmitReview}
            compact
            onViewAllReviews={() => onNavigate('testimonials')}
          />
        </div>
      </section>
    </div>
  );
}

export default HomeTab;
