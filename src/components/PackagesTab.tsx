import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  MapPin,
  Milestone,
  Navigation,
  Scale,
} from 'lucide-react';
import { siteConfig, type BookingPrefill, type CustomerTabKey } from '../config/siteConfig';
import { NOTARY_SERVICES, TRAVEL_BRACKETS } from '../types';
import {
  fetchTripDistanceQuote,
  type TripDistanceResponse,
} from '../services/tripDistanceService';
import { parseAddressParts } from '../utils/tripFeeCalculator';

interface PackagesTabProps {
  onSelectService: (prefill: BookingPrefill) => void;
  onSwitchTab: (tab: CustomerTabKey) => void;
}

export function PackagesTab({ onSelectService, onSwitchTab }: PackagesTabProps) {
  // Interactive Instant Fee Estimator state (preserved 100% from NotarEez ServiceFees + live trip mileage lookup)
  const [selectedService, setSelectedService] = useState(NOTARY_SERVICES[0].id);
  const [quantity, setQuantity] = useState(1);
  const [selectedDistance, setSelectedDistance] = useState('under_10');
  const [customMiles, setCustomMiles] = useState(45);
  const [destinationAddress, setDestinationAddress] = useState('');
  const [tripLoading, setTripLoading] = useState(false);
  const [tripError, setTripError] = useState<string | null>(null);
  const [tripQuote, setTripQuote] = useState<TripDistanceResponse | null>(null);

  const serviceObj = NOTARY_SERVICES.find((s) => s.id === selectedService) || NOTARY_SERVICES[0];
  const notaryFee = serviceObj.fee * quantity;

  const bracket = TRAVEL_BRACKETS.find((b) => b.id === selectedDistance) || TRAVEL_BRACKETS[0];
  const travelFee =
    bracket.id === 'over_40' ? 60 + Math.max(0, customMiles - 40) * 1.0 : bracket.fee;
  const totalFee = notaryFee + travelFee;

  const handleCalculateAddressTrip = async () => {
    const trimmed = destinationAddress.trim();
    if (!trimmed) {
      setTripError('Enter a destination address, city, or ZIP code first.');
      return;
    }
    setTripLoading(true);
    setTripError(null);
    try {
      const quote = await fetchTripDistanceQuote(trimmed);
      setTripQuote(quote);
      setSelectedDistance(quote.calculation.bracket.id);
      if (quote.calculation.bracket.id === 'over_40') {
        setCustomMiles(quote.calculation.billedMiles);
      }
    } catch (err) {
      setTripQuote(null);
      setTripError(
        err instanceof Error
          ? err.message
          : 'Could not calculate mileage right now. You can still choose a bracket below.',
      );
    } finally {
      setTripLoading(false);
    }
  };

  return (
    <section
      aria-label="Mobile Notary Packages & Statutory Fees"
      className="tab-panel-active py-10 sm:py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
    >
      {/* Master PackagesTab Header */}
      <div className="text-center max-w-3xl mx-auto mb-10">
        <p className="font-condensed uppercase text-primary font-bold text-xs sm:text-sm tracking-[0.18em]">
          Florida Maximum Fees · Chapter 117, Florida Statutes
        </p>
        <h2 className="font-slab text-3xl sm:text-4xl font-bold heading-embossed-navy mt-1.5 text-balance">
          Mobile Notary Packages &amp; Statutory Rates
        </h2>
        <p className="text-text-secondary mt-3 text-base leading-relaxed">
          NotarEez Signing Services charges standard Florida statutory rates ($10 per notarial act /
          $30 marriage solemnization) paired with upfront, mileage-based mobile travel fees
          calculated automatically from your address.
        </p>
      </div>

      {/* Master Pricing & Quote Workflow Callout */}
      <div className="card-navy-enamel text-on-secondary rounded-2xl p-6 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="max-w-3xl">
          <h3 className="font-slab text-base sm:text-lg font-bold text-primary-light">
            How Statutory Fees &amp; Mileage-Based Travel Fees Work
          </h3>
          <p className="text-xs sm:text-sm text-chrome-light mt-1 leading-relaxed">
            Pick your notarial act below, enter your destination address to calculate exact driving
            mileage and travel tier automatically, and book your preferred appointment window online.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSwitchTab('book-now')}
          className="btn-enamel-red w-full md:w-auto inline-flex items-center justify-center gap-2 whitespace-nowrap font-bold text-xs sm:text-sm uppercase px-5 py-3.5 rounded-xl shrink-0"
        >
          <span>Book Online Now</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Master 3-Column Embossed Package Cards */}
      <div className="grid gap-8 items-stretch lg:grid-cols-3 mb-14">
        {siteConfig.packages.map((pkg) => (
          <article
            key={pkg.id}
            className={`${
              pkg.popular ? 'card-chrome-enamel-featured' : 'card-chrome-enamel'
            } rounded-2xl p-6 sm:p-8 flex flex-col justify-between`}
          >
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5 border-b border-border-theme">
                <div>
                  <p
                    className={`font-condensed uppercase tracking-[0.16em] text-xs font-bold ${
                      pkg.popular ? 'text-primary' : 'text-text-secondary'
                    }`}
                  >
                    {pkg.badgeText}
                  </p>
                  <h3 className="font-slab text-xl font-bold text-text-primary mt-1">
                    {pkg.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-text-secondary mt-1.5 leading-relaxed">
                    {pkg.description}
                  </p>
                </div>
                <div className="text-right shrink-0 mt-2">
                  <span className="font-slab font-black text-text-primary text-3xl tabular-nums">
                    ${pkg.price.toFixed(2)}
                  </span>
                  <span
                    className={`block font-condensed uppercase tracking-wider text-[11px] font-bold ${
                      pkg.popular ? 'text-primary' : 'text-text-secondary'
                    }`}
                  >
                    {pkg.priceSubtext}
                  </span>
                </div>
              </div>

              <div className="mt-5">
                <p className="text-xs font-bold text-text-primary uppercase tracking-wider mb-3">
                  What is included:
                </p>
                <ul className="space-y-2.5 text-sm text-text-secondary">
                  {pkg.features.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          pkg.popular ? 'text-primary' : 'text-text-primary'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-7 space-y-3">
              <p className="text-[11px] text-text-secondary leading-relaxed">{pkg.footnote}</p>
              <button
                type="button"
                onClick={() =>
                  onSelectService({
                    serviceId: pkg.serviceId,
                    locationType: pkg.id === 'hospital-nursing-care' ? 'hospital' : 'home',
                  })
                }
                className={`${
                  pkg.popular ? 'btn-enamel-red' : 'btn-enamel-navy'
                } w-full font-bold text-xs sm:text-sm uppercase py-3.5 rounded-xl`}
              >
                Select &amp; Book {pkg.name}
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Preserved Full Official Florida Statutory Fee Schedule + Travel Tiers + Instant Estimator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Official Fees Table - 7 Cols */}
        <div className="lg:col-span-7 card-chrome-enamel overflow-hidden">
          <div className="navy-enamel-bar text-on-secondary px-6 py-5 border-b-2 border-primary flex justify-between items-center">
            <div>
              <h3 className="font-slab text-lg font-bold text-primary-light tracking-wider uppercase">
                Official Florida Statutory Fee List
              </h3>
              <p className="text-xs text-chrome-light mt-0.5">
                Chapter 117 maximum notarial act charges
              </p>
            </div>
            <Scale className="w-5 h-5 text-primary-light" aria-hidden="true" />
          </div>

          <div className="divide-y divide-border-theme">
            {NOTARY_SERVICES.map((srv) => (
              <div
                key={srv.id}
                className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-surface-muted/45 transition-colors"
              >
                <div className="flex-1">
                  <h4 className="font-slab font-bold text-text-primary text-base tracking-wide mb-1">
                    {srv.name}
                  </h4>
                  <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                    {srv.description}
                  </p>
                </div>
                <div className="flex items-center sm:justify-end gap-3 shrink-0">
                  <span className="px-4 py-2 bg-surface-muted rounded-lg border border-border-theme text-primary-hover font-mono tabular-nums font-bold text-lg">
                    ${srv.fee}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectService({ serviceId: srv.id })}
                    className="btn-enamel-navy px-3 py-2 text-[11px] uppercase rounded-lg"
                  >
                    Book
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-surface-muted/70 px-6 py-4 border-t border-border-theme text-xs text-text-secondary flex items-start gap-2.5">
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <span className="leading-relaxed">
              Fees listed represent the legal maximum notarial act charge in the State of Florida.
              Mobile travel and convenience fees are charged in addition to these statutory rates.
            </span>
          </div>
        </div>

        {/* Travel Tiers & Instant Fee Estimator - 5 Cols */}
        <div className="lg:col-span-5 space-y-8">
          {/* Travel Fee Brackets */}
          <div className="card-chrome-enamel p-6 sm:p-7">
            <div className="flex items-start justify-between gap-3 mb-2">
              <h3 className="font-slab text-xl font-bold text-text-primary">
                Mobile <span className="text-primary">Travel Fees</span>
              </h3>
              <Milestone className="w-6 h-6 text-primary shrink-0" aria-hidden="true" />
            </div>
            <p className="text-xs sm:text-sm text-text-secondary mb-5 leading-relaxed">
              {siteConfig.serviceArea.travelDisclaimer}
            </p>

            <div className="grid grid-cols-2 gap-3 mb-4">
              {TRAVEL_BRACKETS.map((b) => (
                <div
                  key={b.id}
                  className="p-3.5 rounded-xl enamel-recessed border border-border-theme flex flex-col items-center justify-center text-center"
                >
                  <span className="text-xs font-medium text-text-secondary">{b.milesRange}</span>
                  <span className="text-base sm:text-lg font-mono tabular-nums font-bold text-primary-hover mt-0.5">
                    {b.id === 'over_40' ? '$60 + $1/mi' : `$${b.fee}`}
                  </span>
                </div>
              ))}
            </div>

            <p className="text-xs font-semibold text-primary text-center pt-2 border-t border-border-theme">
              Same-Day &amp; After-Hours Appointments Available
            </p>
          </div>

          {/* Instant Fee Estimator */}
          <div className="card-chrome-enamel p-6 sm:p-7">
            <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-border-theme">
              <span className="p-2 rounded-lg bg-secondary text-primary-light">
                <Calculator className="w-4 h-4" aria-hidden="true" />
              </span>
              <h3 className="font-slab text-lg font-bold text-text-primary">
                Instant Fee Estimator
              </h3>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <label className="block text-text-primary text-xs mb-1.5 font-semibold uppercase tracking-wider">
                  Select Notary Act
                </label>
                <select
                  value={selectedService}
                  onChange={(e) => setSelectedService(e.target.value)}
                  className="input-vellum w-full px-3.5 py-2.5 text-sm font-medium min-h-[44px]"
                >
                  {NOTARY_SERVICES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (${s.fee})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-primary text-xs mb-1.5 font-semibold uppercase tracking-wider">
                    Quantity (Acts)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="input-vellum w-full px-3.5 py-2.5 font-mono tabular-nums text-sm font-semibold min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-text-primary text-xs mb-1.5 font-semibold uppercase tracking-wider">
                    Service Format
                  </label>
                  <div className="w-full min-h-[44px] py-2.5 px-3 rounded-lg border border-border-theme bg-surface-muted text-primary-hover text-xs font-semibold tracking-wide flex items-center justify-center gap-1.5">
                    <Milestone className="w-3.5 h-3.5" aria-hidden="true" /> Mobile In-Person
                  </div>
                </div>
              </div>

              {/* Live Address Mileage Lookup */}
              <div className="p-3.5 rounded-xl enamel-recessed border border-border-theme space-y-2.5">
                <label className="block text-text-primary text-xs font-semibold uppercase tracking-wider">
                  Calculate Exact Mileage by Address
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <MapPin
                      className="w-4 h-4 text-primary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={destinationAddress}
                      onChange={(e) => {
                        setDestinationAddress(e.target.value);
                        if (tripError) setTripError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCalculateAddressTrip();
                        }
                      }}
                      placeholder="Street, City, FL or ZIP"
                      className="input-vellum w-full pl-9 pr-3 py-2 text-xs sm:text-sm min-h-[42px]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={tripLoading || !destinationAddress.trim()}
                    onClick={handleCalculateAddressTrip}
                    className="btn-enamel-navy px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider text-primary-light inline-flex items-center justify-center gap-1.5 min-h-[42px] shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {tripLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{tripLoading ? 'Checking...' : 'Calculate'}</span>
                  </button>
                </div>

                {tripError && (
                  <p className="text-xs text-error flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{tripError}</span>
                  </p>
                )}

                {tripQuote && (
                  <div className="p-2.5 rounded-lg bg-secondary text-on-secondary text-xs flex flex-wrap items-center justify-between gap-2 border border-primary/40">
                    <span className="font-mono font-bold text-primary-light">
                      {tripQuote.calculation.distanceMiles.toFixed(1)} mi
                      {tripQuote.calculation.durationLabel
                        ? ` · ~${tripQuote.calculation.durationLabel}`
                        : ''}
                    </span>
                    <span className="text-chrome-light">
                      Matched:{' '}
                      <strong className="text-on-secondary">
                        {tripQuote.calculation.bracket.milesRange} (${tripQuote.calculation.travelFee})
                      </strong>
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-text-primary text-xs mb-1.5 font-semibold uppercase tracking-wider">
                    Travel Distance Bracket
                  </label>
                  <select
                    value={selectedDistance}
                    onChange={(e) => {
                      setSelectedDistance(e.target.value);
                      setTripQuote(null);
                    }}
                    className="input-vellum w-full px-3.5 py-2.5 text-sm font-medium min-h-[44px]"
                  >
                    {TRAVEL_BRACKETS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.milesRange} ({b.id === 'over_40' ? 'Starts at $60' : `$${b.fee}`})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedDistance === 'over_40' && (
                  <div className="animate-fadeIn p-3.5 rounded-xl enamel-recessed border border-border-theme">
                    <label className="block text-text-primary text-xs mb-1.5 font-semibold">
                      Estimated Distance (Miles)
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min="41"
                        max="200"
                        value={Math.min(200, Math.max(41, customMiles))}
                        onChange={(e) => setCustomMiles(parseInt(e.target.value, 10))}
                        className="w-full accent-primary bg-border-theme rounded-lg h-2 cursor-pointer"
                      />
                      <span className="text-primary-hover font-mono tabular-nums font-bold text-sm shrink-0">
                        {customMiles} mi
                      </span>
                    </div>
                    <p className="text-[11px] text-text-secondary mt-1.5">
                      $60 base for first 40 miles + $1.00 per additional mile.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-border-theme space-y-2">
                <div className="flex justify-between text-xs text-text-secondary">
                  <span>Notary Act Fee ({quantity}x):</span>
                  <span className="font-mono tabular-nums font-semibold text-text-primary">
                    ${notaryFee}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-text-secondary">
                  <span className="flex items-center gap-1.5">
                    Mobile Travel Fee
                    {tripQuote && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-primary">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {tripQuote.calculation.distanceMiles.toFixed(1)} mi
                      </span>
                    )}
                    :
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-text-primary">
                    ${travelFee}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-3 border-t border-dashed border-border-strong/50">
                  <span className="font-slab text-sm font-bold text-text-primary">
                    Estimated Total:
                  </span>
                  <span className="text-2xl font-mono tabular-nums font-bold text-primary-hover">
                    ${totalFee}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const addrParts = tripQuote
                    ? parseAddressParts(tripQuote.destination)
                    : destinationAddress.trim()
                      ? parseAddressParts(destinationAddress)
                      : null;
                  onSelectService({
                    serviceId: selectedService,
                    quantity,
                    distanceBracketId: selectedDistance,
                    customDistanceMiles:
                      selectedDistance === 'over_40' ? customMiles : undefined,
                    streetAddress: addrParts?.streetAddress,
                    city: addrParts?.city,
                    zipCode: addrParts?.zipCode,
                  });
                }}
                className="btn-enamel-red w-full py-3.5 text-xs uppercase rounded-xl min-h-[46px] mt-2 cursor-pointer"
              >
                Book This Estimate Now
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PackagesTab;
