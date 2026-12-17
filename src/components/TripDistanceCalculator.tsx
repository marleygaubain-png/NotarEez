import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calculator,
  Clock,
  Info,
  Loader2,
  MapPin,
  Navigation,
  Route,
} from 'lucide-react';
import { NOTARY_SERVICES } from '../types';
import { siteConfig, type BookingPrefill } from '../config/siteConfig';
import {
  fetchTripDistanceQuote,
  type TripDistanceResponse,
} from '../services/tripDistanceService';
import { parseAddressParts } from '../utils/tripFeeCalculator';

interface TripDistanceCalculatorProps {
  /** Show notary act + quantity selectors to compute full itemized total */
  showServiceSelector?: boolean;
  /** Optional callback to jump straight into Book Online with calculated address + bracket */
  onBookWithQuote?: (prefill: BookingPrefill) => void;
  /** Optional heading override */
  title?: string;
  subtitle?: string;
}

export function TripDistanceCalculator({
  showServiceSelector = true,
  onBookWithQuote,
  title = 'Trip Mileage & Travel Fee Calculator',
  subtitle = 'Enter any Central Florida address, city, or ZIP code to calculate live driving mileage from our Eagle Lake dispatch area and your exact mobile travel fee tier.',
}: TripDistanceCalculatorProps) {
  const [addressInput, setAddressInput] = useState('');
  const [serviceId, setServiceId] = useState(NOTARY_SERVICES[0].id);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TripDistanceResponse | null>(null);

  const selectedService =
    NOTARY_SERVICES.find((s) => s.id === serviceId) || NOTARY_SERVICES[0];
  const notaryFee = selectedService.fee * quantity;
  const travelFee = result ? result.calculation.travelFee : 0;
  const estimatedTotal = notaryFee + travelFee;

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = addressInput.trim();
    if (!trimmed) {
      setError('Please enter a destination street address, city, or ZIP code.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const quote = await fetchTripDistanceQuote(trimmed);
      setResult(quote);
    } catch (err) {
      setResult(null);
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to calculate mileage right now. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBookNow = () => {
    if (!onBookWithQuote || !result) return;
    const parts = parseAddressParts(result.destination);
    onBookWithQuote({
      serviceId: showServiceSelector ? serviceId : undefined,
      quantity: showServiceSelector ? quantity : undefined,
      streetAddress: parts.streetAddress,
      city: parts.city,
      zipCode: parts.zipCode,
      distanceBracketId: result.calculation.bracket.id,
      customDistanceMiles:
        result.calculation.bracket.id === 'over_40'
          ? result.calculation.billedMiles
          : undefined,
    });
  };

  return (
    <div className="card-chrome-enamel-featured rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-border/70">
        <div className="flex items-start gap-3">
          <span className="p-2.5 rounded-xl bg-secondary border border-primary/50 text-primary-light shrink-0 mt-0.5">
            <Route className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary block">
              Live Driving Distance · Private Eagle Lake Dispatch Hub
            </span>
            <h3 className="font-slab text-xl sm:text-2xl font-bold text-secondary mt-0.5">
              {title}
            </h3>
            <p className="text-xs sm:text-sm text-text-secondary mt-1 leading-relaxed max-w-2xl">
              {subtitle}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleCalculate} className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-end">
          <div className={showServiceSelector ? 'lg:col-span-6' : 'lg:col-span-9'}>
            <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
              Destination Address, City, or ZIP Code
            </label>
            <div className="relative">
              <MapPin
                className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={addressInput}
                onChange={(e) => {
                  setAddressInput(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g. 100 S Orange Ave, Orlando, FL 32801"
                className="input-vellum w-full pl-10 pr-4 py-3 text-sm min-h-[46px]"
              />
            </div>
          </div>

          {showServiceSelector && (
            <>
              <div className="lg:col-span-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                  Notary Act
                </label>
                <select
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="input-vellum w-full px-3 py-3 text-sm font-medium min-h-[46px]"
                >
                  {NOTARY_SERVICES.map((srv) => (
                    <option key={srv.id} value={srv.id}>
                      {srv.name} (${srv.fee})
                    </option>
                  ))}
                </select>
              </div>
              <div className="lg:col-span-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                  Qty
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={quantity}
                  onChange={(e) =>
                    setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))
                  }
                  className="input-vellum w-full px-3 py-3 text-sm font-mono tabular-nums font-bold text-center min-h-[46px]"
                />
              </div>
            </>
          )}

          <div className={showServiceSelector ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <button
              type="submit"
              disabled={loading || !addressInput.trim()}
              className="btn-enamel-red w-full py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-[0.14em] min-h-[46px] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Calculating...</span>
                </>
              ) : (
                <>
                  <Navigation className="w-4 h-4" aria-hidden="true" />
                  <span>Calculate</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-error-surface border border-error-border text-error text-xs sm:text-sm flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {/* Calculated Distance & Fee Output Panel */}
      {result && (
        <div className="card-navy-enamel rounded-2xl p-6 text-on-secondary space-y-5 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-primary/30">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary-light block">
                Calculated From Eagle Lake, FL Dispatch Hub
              </span>
              <p className="text-sm font-semibold text-on-secondary mt-0.5">
                Destination: <span className="text-primary-light">{result.destination}</span>
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-primary/20 border border-primary/50 text-primary-light font-mono text-xs font-bold self-start sm:self-center">
              {result.calculation.bracket.milesRange} Tier
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-white/5 border border-primary/25">
              <span className="text-[11px] uppercase tracking-wider text-chrome-light font-semibold flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5 text-primary-light" aria-hidden="true" />
                Driving Distance
              </span>
              <p className="font-mono text-2xl font-bold text-on-secondary mt-1 tabular-nums">
                {result.calculation.distanceMiles.toFixed(1)} mi
              </p>
              {result.calculation.durationLabel && (
                <p className="text-xs text-chrome-light mt-1 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-primary-light" aria-hidden="true" />
                  Est. {result.calculation.durationLabel} drive
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-white/5 border border-primary/25">
              <span className="text-[11px] uppercase tracking-wider text-chrome-light font-semibold flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-primary-light" aria-hidden="true" />
                Mobile Travel Fee
              </span>
              <p className="font-mono text-2xl font-bold text-primary-light mt-1 tabular-nums">
                ${result.calculation.travelFee.toFixed(2)}
              </p>
              <p className="text-[11px] text-chrome-light mt-1 leading-snug">
                {result.calculation.rateBreakdown}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-primary/15 border border-primary/50">
              <span className="text-[11px] uppercase tracking-wider text-primary-light font-bold block">
                {showServiceSelector ? 'Estimated Combined Total' : 'Matched Travel Quote'}
              </span>
              <p className="font-mono text-2xl font-bold text-primary-light mt-1 tabular-nums">
                ${(showServiceSelector ? estimatedTotal : travelFee).toFixed(2)}
              </p>
              {showServiceSelector ? (
                <p className="text-[11px] text-on-secondary/90 mt-1">
                  ${notaryFee.toFixed(2)} statutory ({quantity}x ${selectedService.fee}) + $
                  {travelFee.toFixed(2)} travel
                </p>
              ) : (
                <p className="text-[11px] text-on-secondary/90 mt-1">
                  Plus Florida statutory fee ($10/act or $30 marriage)
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-primary/25">
            <p className="text-xs text-chrome-light flex items-start gap-2 leading-relaxed max-w-2xl">
              <Info className="w-4 h-4 text-primary-light shrink-0 mt-0.5" aria-hidden="true" />
              <span>{siteConfig.serviceArea.travelDisclaimer}</span>
            </p>
            {onBookWithQuote && (
              <button
                type="button"
                onClick={handleBookNow}
                className="btn-enamel-red px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              >
                <span>Book With This Quote</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default TripDistanceCalculator;
