import React from 'react';
import {
  ArrowRight,
  Award,
  CalendarCheck,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { siteConfig, type CustomerTabKey } from '../config/siteConfig';
import { BrandLogo } from './BrandLogo';
import ContactQRCode from './ContactQRCode';

interface MeetNotaryTabProps {
  onNavigate: (tab: CustomerTabKey) => void;
}

export function MeetNotaryTab({ onNavigate }: MeetNotaryTabProps) {
  const { brand, copy } = siteConfig;

  return (
    <section
      aria-label="Meet Your Mobile Notary"
      className="tab-panel-active bg-background text-text-primary"
    >
      {/* Executive Obsidian Header Band */}
      <div className="hero-bg text-on-secondary py-14 sm:py-16 px-4 sm:px-6 lg:px-8 border-b border-primary/40">
        <div className="max-w-6xl mx-auto text-center">
          <p className="font-condensed uppercase text-primary-light font-bold text-xs sm:text-sm tracking-[0.2em]">
            Meet Your Commissioned Mobile Notary
          </p>
          <h2 className="font-slab heading-gold-foil text-3xl sm:text-5xl font-bold mt-2 [text-wrap:balance]">
            {brand.leadNotaryName}
          </h2>
          <p className="text-primary-light font-semibold text-xs sm:text-sm uppercase tracking-[0.16em] mt-2">
            {brand.leadNotaryTitle}
          </p>
          <div className="divider-art-deco max-w-xs mx-auto my-5" />
          <p className="font-editorial italic text-xl sm:text-2xl text-on-secondary max-w-2xl mx-auto">
            “{brand.signatureQuote}”
          </p>
        </div>
      </div>
      <div className="chrome-divider" />

      {/* Main Editorial Bio & Credential Grid */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Embossed Gold Medallion Crest & Credentials Card (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="card-navy-enamel rounded-2xl p-8 text-on-secondary text-center space-y-6">
              <div className="flex justify-center">
                <BrandLogo variant="hero" className="h-44 w-44" />
              </div>

              <div>
                <h3 className="font-slab text-2xl font-bold text-primary-light">
                  {brand.leadNotaryName}
                </h3>
                <p className="text-xs uppercase tracking-[0.18em] text-chrome-light mt-1">
                  {brand.fullName}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 text-left text-xs">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-primary/15 border border-primary/50">
                  <Award className="w-4 h-4 text-primary-light shrink-0" aria-hidden="true" />
                  <span className="text-primary-light font-bold">
                    NNA Certified Notary Signing Agent &amp; Background Screened
                  </span>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-primary/25">
                  <ShieldCheck className="w-4 h-4 text-primary-light shrink-0" aria-hidden="true" />
                  <span className="text-on-secondary font-medium">{brand.leadNotaryCredentials}</span>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-primary/25">
                  <MapPin className="w-4 h-4 text-primary-light shrink-0" aria-hidden="true" />
                  <span className="text-on-secondary font-medium">{brand.leadNotaryStats}</span>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-primary/25">
                  <Scale className="w-4 h-4 text-primary-light shrink-0" aria-hidden="true" />
                  <span className="text-on-secondary font-medium">
                    Authorized Florida Marriage Ceremony Officer
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <a
                  href={brand.phoneHref}
                  className="btn-enamel-red flex-1 py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>{brand.phoneDisplay}</span>
                </a>
                <a
                  href={`mailto:${brand.email}`}
                  className="flex-1 py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-[0.14em] border border-primary/50 text-primary-light hover:bg-primary/15 transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>Email Georgina</span>
                </a>
              </div>
            </div>

            {/* Scannable Contact Card */}
            <div className="flex justify-center">
              <ContactQRCode />
            </div>
          </div>

          {/* Right Column: Bio Story, Standards & Guarantees (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="card-chrome-enamel-featured rounded-2xl p-7 sm:p-9 space-y-5">
              <div className="flex items-center gap-2.5 text-primary text-xs font-bold uppercase tracking-[0.18em]">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Personal Service · Executive Standards</span>
              </div>

              <h3 className="font-slab text-2xl sm:text-3xl font-bold text-secondary">
                Dedicated to Seamless, Stress-Free Signings
              </h3>

              <div className="space-y-4 text-sm sm:text-base text-text-secondary leading-relaxed">
                {brand.leadNotaryBio.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              <div className="pt-4 border-t border-border/70 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                {[
                  'Acknowledgments, Jurats, Oaths & Certified Copies ($10/act)',
                  'Authorized Marriage Ceremony Solemnization ($30/ceremony)',
                  'Home, Office, Hospital Bedside & Nursing Home Visits',
                  'Automatic Mileage-Based Travel Fees Calculated Upfront',
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-surface-muted/80 border border-border/70"
                  >
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="font-semibold text-secondary">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Chapter 117 Assurance Card */}
            <div className="card-chrome-enamel rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-secondary border border-primary/50 text-primary-light flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h4 className="font-slab text-lg font-bold text-secondary">
                  {copy.workmanshipGuarantee.title}
                </h4>
                <p className="text-sm text-text-secondary leading-relaxed">
                  {copy.workmanshipGuarantee.description}
                </p>
                <div className="pt-3 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('book-now')}
                    className="btn-enamel-red px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <CalendarCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Book an Appointment</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('services')}
                    className="btn-enamel-navy px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 text-primary-light cursor-pointer"
                  >
                    <span>Explore Rates</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
