import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  Info,
  MapPin,
  Milestone,
  Phone,
  Search,
} from 'lucide-react';
import { TRAVEL_BRACKETS } from '../types';
import {
  siteConfig,
  type BookingPrefill,
  type CustomerTabKey,
} from '../config/siteConfig';
import { TripDistanceCalculator } from './TripDistanceCalculator';

interface ServiceAreaTabProps {
  onBookWithArea: (prefill: BookingPrefill) => void;
  onNavigate: (tab: CustomerTabKey) => void;
}

export function ServiceAreaTab({ onBookWithArea, onNavigate }: ServiceAreaTabProps) {
  const { brand, serviceArea } = siteConfig;
  const [cityFilter, setCityFilter] = useState('');

  const filteredRegions = useMemo(() => {
    const q = cityFilter.trim().toLowerCase();
    if (!q) return serviceArea.regions;
    return serviceArea.regions.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.cities.some((c) => c.toLowerCase().includes(q)),
    );
  }, [cityFilter, serviceArea.regions]);

  return (
    <section
      aria-label="Central Florida Service Area & Travel Brackets"
      className="tab-panel-active bg-background text-text-primary"
    >
      {/* Executive Obsidian Header Band */}
      <div className="hero-bg text-on-secondary py-14 sm:py-16 px-4 sm:px-6 lg:px-8 border-b border-primary/40">
        <div className="max-w-6xl mx-auto text-center">
          <p className="font-condensed uppercase text-primary-light font-bold text-xs sm:text-sm tracking-[0.2em]">
            {serviceArea.publicRegionLabel}
          </p>
          <h2 className="font-slab heading-gold-foil text-3xl sm:text-5xl font-bold mt-2 [text-wrap:balance]">
            Where We Travel Across Central Florida
          </h2>
          <div className="divider-art-deco max-w-xs mx-auto my-4" />
          <p className="text-chrome-light text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Direct mobile dispatch from our {serviceArea.hubLabel} hub to your home, office,
            hospital bedside, or nursing home. Select your city below to prefill your booking.
          </p>
        </div>
      </div>
      <div className="chrome-divider" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
        {/* Distance Bracket Summary Bar */}
        <div className="card-navy-enamel rounded-2xl p-6 sm:p-8 text-on-secondary space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-primary/20 border border-primary/40 text-primary-light shrink-0">
                <Milestone className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-slab text-xl font-bold text-primary-light">
                  Mobile Travel Distance Brackets
                </h3>
                <p className="text-xs text-chrome-light">
                  Calculated automatically by driving mileage from our Eagle Lake, FL dispatch area
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="text-xs font-bold uppercase tracking-wider text-primary-light hover:underline inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Open Instant Fee Estimator</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {TRAVEL_BRACKETS.map((brk) => (
              <div
                key={brk.id}
                className="rounded-xl p-4 bg-white/5 border border-primary/30 text-center"
              >
                <span className="block text-[11px] uppercase tracking-wider text-chrome-light font-semibold">
                  {brk.milesRange}
                </span>
                <span className="block font-mono text-lg font-bold text-primary-light mt-1 tabular-nums">
                  {brk.id === 'over_40' ? '$60 + $1/mi' : `$${brk.fee}`}
                </span>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-primary/10 border border-primary/35 flex items-start gap-3 text-xs text-on-secondary leading-relaxed">
            <Info className="w-4 h-4 text-primary-light shrink-0 mt-0.5" aria-hidden="true" />
            <p>{serviceArea.travelDisclaimer}</p>
          </div>
        </div>

        {/* Live Driving Mileage & Travel Fee Calculator */}
        <TripDistanceCalculator onBookWithQuote={onBookWithArea} />

        {/* City Search Bar */}
        <div className="card-chrome-enamel rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-slab text-lg font-bold text-secondary">
              Find Your City or Region
            </h3>
            <p className="text-xs text-text-secondary mt-0.5">
              Click any city chip to jump directly into Book Online with your region pre-selected.
            </p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search
              className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              placeholder="Search Winter Haven, Orlando, Lakeland..."
              className="input-vellum w-full pl-10 pr-4 py-2.5 text-sm min-h-[44px]"
            />
          </div>
        </div>

        {/* 4 Regional Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredRegions.map((region, index) => (
            <article
              key={region.title}
              className={`${
                index === 0 ? 'card-chrome-enamel-featured' : 'card-chrome-enamel'
              } rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-5`}
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border/70">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                      {region.rangeLabel}
                    </span>
                    <h3 className="font-slab text-xl font-bold text-secondary mt-1">
                      {region.title}
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-secondary text-primary-light font-mono text-xs font-bold border border-primary/40">
                    {region.estimatedTravelLabel}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 mt-4">
                  {region.cities.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() =>
                        onBookWithArea({
                          city,
                          distanceBracketId: region.estimatedBracketId,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-muted border border-border hover:border-primary hover:bg-primary/10 text-xs font-semibold text-secondary transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3 h-3 text-primary" aria-hidden="true" />
                      <span>{city}</span>
                    </button>
                  ))}
                </div>

                {region.outsideNote && (
                  <p className="mt-4 text-xs text-text-secondary leading-relaxed italic">
                    {region.outsideNote}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  onBookWithArea({
                    city: region.cities[0],
                    distanceBracketId: region.estimatedBracketId,
                  })
                }
                className="btn-enamel-red w-full py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4" aria-hidden="true" />
                <span>Book in This Area</span>
              </button>
            </article>
          ))}
        </div>

        {/* Custom Area Callout */}
        <div className="card-chrome-enamel rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-2xl">
            <h3 className="font-slab text-xl font-bold text-secondary">
              Don’t See Your City Listed?
            </h3>
            <p className="text-sm text-text-secondary mt-1 leading-relaxed">
              Georgina travels throughout Polk, Osceola, Orange, Seminole, and Lake counties. Enter
              your exact address in the mileage calculator above or reach out directly with any
              special scheduling questions.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href={brand.phoneHref}
              className="btn-enamel-red px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>{brand.phoneDisplay}</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="btn-enamel-navy px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-[0.14em] text-primary-light inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Request Custom Quote</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
