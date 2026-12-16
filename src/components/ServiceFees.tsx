import React, { useState } from 'react';
import { NOTARY_SERVICES, TRAVEL_BRACKETS } from '../types';
import { Scale, Milestone, Calculator, Info } from 'lucide-react';

interface ServiceFeesProps {
  onBookClick?: () => void;
}

export default function ServiceFees({ onBookClick }: ServiceFeesProps) {
  const [selectedService, setSelectedService] = useState(NOTARY_SERVICES[0].id);
  const [quantity, setQuantity] = useState(1);
  const [selectedDistance, setSelectedDistance] = useState('under_10');
  const [customMiles, setCustomMiles] = useState(45);

  // Fee calculation logic
  const serviceObj = NOTARY_SERVICES.find(s => s.id === selectedService) || NOTARY_SERVICES[0];
  const notaryFee = serviceObj.fee * quantity;
  
  let travelFee = 0;
  const bracket = TRAVEL_BRACKETS.find(b => b.id === selectedDistance) || TRAVEL_BRACKETS[0];
  if (bracket.id === 'over_40') {
    const extraMiles = Math.max(0, customMiles - 40);
    travelFee = 60 + extraMiles * 1.0;
  } else {
    travelFee = bracket.fee;
  }

  const totalFee = notaryFee + travelFee;

  return (
    <section id="fees-section" className="bg-[#FAF8F3] text-[#1E242B]">
      
      {/* Executive Midnight Header Band */}
      <div className="bg-midnight-hero text-[#F7F4EC] py-16 px-4 md:px-8 border-b border-[#C8A45D]/40">
        <div className="max-w-6xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 text-[#EAD196] text-xs font-semibold tracking-[0.2em] uppercase mb-3">
            <Scale className="w-4 h-4 text-[#C8A45D]" />
            <span>Florida Statute Aligned</span>
          </div>
          <h2 className="heading-gold-foil text-3xl sm:text-5xl font-bold tracking-wide mb-2 [text-wrap:balance]">
            Official Notary Fee List
          </h2>
          <p className="font-editorial italic text-xl text-[#F5E2AC] mb-4">
            Florida Maximum Fees (Chapter 117, Florida Statutes)
          </p>
          <div className="divider-art-deco max-w-sm mx-auto mb-5" />
          <p className="max-w-2xl mx-auto text-[#CFD5DF] text-sm md:text-[15px] leading-relaxed">
            NotarEez Signing Services charges standard statutory rates for notarization, with transparent, flat-rate, and negotiable mobile travel convenience fees.
          </p>
        </div>
      </div>

      {/* Main Content Grid on Legal Vellum Ivory */}
      <div className="max-w-6xl mx-auto py-14 md:py-20 px-4 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Official Fees Table - 7 Cols */}
          <div className="lg:col-span-7 card-notary-gilded overflow-hidden">
            <div className="bg-[#11161F] text-[#F7F4EC] px-6 py-5 border-b border-[#C8A45D]/40 flex justify-between items-center">
              <div>
                <h3 className="font-display text-lg font-bold text-[#F5E2AC] tracking-wider uppercase">
                  Notarial Service
                </h3>
                <p className="text-xs text-[#C6CCD6] mt-0.5">Per notarial act or ceremony</p>
              </div>
              <Scale className="w-5 h-5 text-[#C8A45D]" />
            </div>

            <div className="divide-y divide-[#C8A45D]/20">
              {NOTARY_SERVICES.map((srv) => (
                <div
                  key={srv.id}
                  className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-[#FAF8F3] transition-colors"
                >
                  <div className="flex-1">
                    <h4 className="font-display font-bold text-[#11161F] text-base tracking-wide mb-1">
                      {srv.name}
                    </h4>
                    <p className="text-xs sm:text-sm text-[#4A5360] leading-relaxed">
                      {srv.description}
                    </p>
                  </div>
                  <div className="flex items-center sm:justify-end shrink-0">
                    <span className="px-4 py-2 bg-[#FAF4E6] rounded-md border border-[#C8A45D]/50 text-[#6E521F] font-mono tabular-nums font-bold text-lg">
                      ${srv.fee}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-[#FAF8F3] px-6 py-4 border-t border-[#C8A45D]/25 text-xs text-[#4A5360] flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#755928] shrink-0 mt-0.5" />
              <span className="leading-relaxed">
                Fees listed represent the legal maximum notarial act charge in the State of Florida. Mobile travel and convenience fees are charged in addition to these statutory rates.
              </span>
            </div>
          </div>

          {/* Travel and Calculator Panel - 5 Cols */}
          <div className="lg:col-span-5 space-y-8">
            
            {/* Travel Fees List */}
            <div className="card-notary-gilded p-6 sm:p-7">
              <div className="flex items-start justify-between gap-3 mb-2">
                <h3 className="font-display text-xl font-bold text-[#11161F]">
                  Mobile <span className="text-[#8E6B2A]">Travel Fee</span>
                </h3>
                <Milestone className="w-6 h-6 text-[#C8A45D] shrink-0" />
              </div>
              <p className="text-xs sm:text-sm text-[#4A5360] mb-6 leading-relaxed">
                Based on round-trip distance from starting point in{' '}
                <span className="text-[#6E521F] font-semibold">Eagle Lake, FL (subject to change)</span>. Travel fees are{' '}
                <span className="text-[#6E521F] font-semibold">negotiable and will be agreed upon prior to finalized booking</span>, depending on where Georgina is at that moment in time.
              </p>

              <div className="grid grid-cols-2 gap-3 mb-5">
                {TRAVEL_BRACKETS.map((b) => (
                  <div 
                    key={b.id}
                    className="p-3.5 rounded-lg bg-[#FAF8F3] border border-[#C8A45D]/35 flex flex-col items-center justify-center text-center"
                  >
                    <span className="text-xs font-medium text-[#5C6470]">{b.milesRange}</span>
                    <span className="text-base sm:text-lg font-mono tabular-nums font-bold text-[#6E521F] mt-0.5">
                      {b.id === 'over_40' ? '$60 + $1/mi' : `$${b.fee}`}
                    </span>
                  </div>
                ))}
              </div>

              <p className="text-xs font-semibold text-[#755928] text-center pt-2 border-t border-[#C8A45D]/20">
                Same-Day & After-Hours Appointments Available
              </p>
            </div>

            {/* Instant Fee Estimator */}
            <div className="card-notary-gilded p-6 sm:p-7">
              <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-[#C8A45D]/25">
                <span className="p-2 rounded-md bg-[#11161F] text-[#F5E2AC]">
                  <Calculator className="w-4 h-4" />
                </span>
                <h3 className="font-display text-lg font-bold text-[#11161F]">
                  Instant Fee Estimator
                </h3>
              </div>
              
              <div className="space-y-4 text-sm">
                
                {/* Service Selection */}
                <div>
                  <label className="block text-[#1E242B] text-xs mb-1.5 font-semibold uppercase tracking-wider">
                    Select Notary Act
                  </label>
                  <select 
                    value={selectedService} 
                    onChange={(e) => {
                      setSelectedService(e.target.value);
                    }}
                    className="input-vellum w-full px-3.5 py-2.5 text-sm font-medium min-h-[44px]"
                  >
                    {NOTARY_SERVICES.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} (${s.fee})</option>
                    ))}
                  </select>
                </div>

                {/* Quantity and Service Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#1E242B] text-xs mb-1.5 font-semibold uppercase tracking-wider">
                      Quantity (Acts)
                    </label>
                    <input 
                      type="number" 
                      min="1" 
                      max="50" 
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                      className="input-vellum w-full px-3.5 py-2.5 font-mono tabular-nums text-sm font-semibold min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#1E242B] text-xs mb-1.5 font-semibold uppercase tracking-wider">
                      Service Format
                    </label>
                    <div className="w-full min-h-[44px] py-2.5 px-3 rounded-lg border border-[#C8A45D]/40 bg-[#FAF4E6] text-[#6E521F] text-xs font-semibold tracking-wide flex items-center justify-center gap-1.5">
                      <Milestone className="w-3.5 h-3.5" /> Mobile In-Person
                    </div>
                  </div>
                </div>

                {/* Distance Selector */}
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="block text-[#1E242B] text-xs mb-1.5 font-semibold uppercase tracking-wider">
                      Travel Distance Bracket
                    </label>
                    <select 
                      value={selectedDistance} 
                      onChange={(e) => setSelectedDistance(e.target.value)}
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
                    <div className="animate-fadeIn p-3.5 rounded-lg bg-[#FAF8F3] border border-[#C8A45D]/30">
                      <label className="block text-[#1E242B] text-xs mb-1.5 font-semibold">
                        Estimated Distance (Miles)
                      </label>
                      <div className="flex items-center gap-3">
                        <input 
                          type="range" 
                          min="41" 
                          max="120" 
                          value={customMiles}
                          onChange={(e) => setCustomMiles(parseInt(e.target.value))}
                          className="w-full accent-[#A8833E] bg-[#E5DEC9] rounded-lg h-2 cursor-pointer"
                        />
                        <span className="text-[#6E521F] font-mono tabular-nums font-bold text-sm shrink-0">
                          {customMiles} mi
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5C6470] mt-1.5">
                        $60 base for first 40 miles + $1.00 per additional mile.
                      </p>
                    </div>
                  )}
                </div>

                {/* Fee Output Summary */}
                <div className="mt-5 pt-4 border-t border-[#C8A45D]/30 space-y-2">
                  <div className="flex justify-between text-xs text-[#4A5360]">
                    <span>Notary Act Fee ({quantity}x):</span>
                    <span className="font-mono tabular-nums font-semibold text-[#1E242B]">${notaryFee}</span>
                  </div>
                  <div className="flex justify-between text-xs text-[#4A5360]">
                    <span>Mobile Travel Fee:</span>
                    <span className="font-mono tabular-nums font-semibold text-[#1E242B]">${travelFee}</span>
                  </div>
                  <div className="flex justify-between items-center pt-3 border-t border-dashed border-[#C8A45D]/40">
                    <span className="font-display text-sm font-bold text-[#11161F]">Estimated Total:</span>
                    <span className="text-2xl font-mono tabular-nums font-bold text-[#6E521F]">
                      ${totalFee}
                    </span>
                  </div>
                </div>

                {/* Travel Fee Communication disclaimer */}
                <div className="p-3.5 bg-[#FAF8F3] border border-[#C8A45D]/35 rounded-lg text-xs text-[#3A424E] space-y-1">
                  <div className="flex items-center gap-1.5 text-[#6E521F] font-semibold">
                    <Info className="w-3.5 h-3.5 shrink-0" />
                    <span>Travel Fee & Communication</span>
                  </div>
                  <p className="leading-relaxed text-xs">
                    Travel fees are <span className="text-[#6E521F] font-semibold">negotiable and agreed upon prior to finalized booking</span> based on a starting point of Eagle Lake, FL (which is subject to change depending on Georgina's location at that moment in time). You will receive a follow-up communication via <span className="text-[#11161F] font-semibold">text message</span> about the travel fee if it applies.
                  </p>
                </div>

                {/* CTA to Booking */}
                <button 
                  type="button"
                  onClick={() => {
                    if (onBookClick) {
                      onBookClick();
                    } else {
                      window.location.hash = '#booking-section';
                    }
                  }}
                  className="btn-gilded-gold w-full py-3.5 text-xs uppercase min-h-[46px] mt-2"
                >
                  Book This Service Now
                </button>

              </div>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
}
