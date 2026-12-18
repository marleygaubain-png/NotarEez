import React from 'react';
import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { siteConfig, type CustomerTabKey } from '../config/siteConfig';
import type { NavigateOptions } from './Header';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onNavigate: (tab: CustomerTabKey, options?: NavigateOptions) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { brand, serviceArea } = siteConfig;

  return (
    <footer className="navy-enamel-bar text-on-secondary border-t-2 border-primary/50 mt-auto">
      <div className="chrome-divider" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Col 1: Brand Emblem, Signature Quote & Credentials */}
          <div className="lg:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('home', { section: 'overview' })}
              className="flex items-center gap-3 text-left group cursor-pointer"
            >
              <BrandLogo variant="dark-surface" className="h-14 w-14" />
              <div>
                <h3 className="font-slab font-bold text-lg tracking-[0.14em] uppercase text-on-secondary group-hover:text-primary-light transition-colors">
                  Notar<span className="text-primary-light">Eez</span>
                </h3>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-chrome-light">
                  Signing Services
                </p>
              </div>
            </button>

            <p className="font-editorial italic text-lg text-primary-light leading-snug">
              “{brand.signatureQuote}”
            </p>

            <p className="text-xs text-chrome-light leading-relaxed">
              {brand.statuteNotice}
            </p>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-primary-light">
                <ShieldCheck className="w-4 h-4 text-primary-light shrink-0" aria-hidden="true" />
                <span>NNA Certified Notary Signing Agent · Background Screened</span>
              </div>
              <p className="text-[11px] text-chrome-light leading-snug">
                {brand.leadNotaryCredentials}
              </p>
            </div>
          </div>

          {/* Col 2: Quick Navigation Links */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-slab text-xs font-bold uppercase tracking-[0.18em] text-primary-light">
              Navigation
            </h4>
            <ul className="grid grid-cols-2 md:grid-cols-1 gap-2 text-sm">
              {[
                { key: 'home' as CustomerTabKey, label: 'Home' },
                { key: 'services' as CustomerTabKey, label: 'Packages & Statutory Rates' },
                { key: 'book-now' as CustomerTabKey, label: 'Book Online' },
                { key: 'appointments' as CustomerTabKey, label: 'My Account' },
                { key: 'service-area' as CustomerTabKey, label: 'Service Area' },
                { key: 'meet-notary' as CustomerTabKey, label: 'Meet Your Notary' },
                { key: 'faq' as CustomerTabKey, label: 'Notary FAQ' },
                { key: 'testimonials' as CustomerTabKey, label: 'Client Reviews' },
                { key: 'contact' as CustomerTabKey, label: 'Contact Georgina' },
              ].map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.key)}
                    className="text-chrome-light hover:text-primary-light transition-colors text-xs sm:text-sm font-medium cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Central Florida Dispatch Areas */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="font-slab text-xs font-bold uppercase tracking-[0.18em] text-primary-light">
              Service Areas
            </h4>
            <ul className="space-y-1.5 text-xs text-chrome-light">
              {[
                'Eagle Lake (Hub)',
                'Winter Haven & Bartow',
                'Lakeland & Auburndale',
                'Orlando & Winter Park',
                'Kissimmee & Celebration',
                'Sanford & Central FL',
              ].map((city) => (
                <li key={city} className="flex items-center gap-1.5">
                  <MapPin className="w-3 h-3 text-primary-light/80 shrink-0" aria-hidden="true" />
                  <span>{city}</span>
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-chrome-light/80 pt-1">
              {serviceArea.publicRegionSummary}
            </p>
          </div>

          {/* Col 4: Direct Contact */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-slab text-xs font-bold uppercase tracking-[0.18em] text-primary-light">
              Direct Mobile Dispatch
            </h4>
            <div className="space-y-2.5">
              <a
                href={brand.phoneHref}
                className="flex items-center gap-3 p-3 rounded-xl bg-secondary-light/90 border border-primary/35 hover:border-primary-light transition-colors group"
              >
                <span className="p-2 rounded-lg bg-primary/15 text-primary-light shrink-0">
                  <Phone className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-chrome-light font-semibold">
                    {brand.phoneLabel}
                  </span>
                  <span className="block text-sm font-mono font-bold text-on-secondary group-hover:text-primary-light tabular-nums">
                    {brand.phoneDisplay}
                  </span>
                </div>
              </a>

              <a
                href={`mailto:${brand.email}`}
                className="flex items-center gap-3 p-3 rounded-xl bg-secondary-light/90 border border-primary/35 hover:border-primary-light transition-colors group"
              >
                <span className="p-2 rounded-lg bg-primary/15 text-primary-light shrink-0">
                  <Mail className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <span className="block text-[10px] uppercase tracking-wider text-chrome-light font-semibold">
                    Email Directly
                  </span>
                  <span className="block text-xs font-semibold text-on-secondary group-hover:text-primary-light break-all">
                    {brand.email}
                  </span>
                </div>
              </a>
            </div>
            <p className="font-editorial italic text-base text-primary-light pt-1">
              {brand.tagline}
            </p>
          </div>
        </div>

        {/* Bottom Copyright & Legal Links Bar */}
        <div className="mt-10 pt-6 border-t border-primary/25 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-chrome-light">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1">
            <p>
              © {new Date().getFullYear()} {brand.fullName}. All Rights Reserved.
            </p>
            <span className="hidden sm:inline text-primary/40" aria-hidden="true">
              |
            </span>
            <nav aria-label="Legal" className="flex items-center gap-4">
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('privacy');
                }}
                className="text-chrome-light hover:text-primary-light underline-offset-4 hover:underline transition-colors font-medium whitespace-nowrap"
              >
                Privacy Policy
              </a>
              <a
                href="/terms"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('terms');
                }}
                className="text-chrome-light hover:text-primary-light underline-offset-4 hover:underline transition-colors font-medium whitespace-nowrap"
              >
                Terms of Service
              </a>
            </nav>
          </div>
          <p className="text-[11px] text-chrome-light/80 text-center sm:text-right">
            Owned &amp; Operated by {brand.leadNotaryName} · NNA Certified Notary Signing Agent · Central Florida
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
