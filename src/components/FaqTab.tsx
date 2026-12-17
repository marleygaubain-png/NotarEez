import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { siteConfig, type CustomerTabKey } from '../config/siteConfig';

interface FaqTabProps {
  onNavigate: (tab: CustomerTabKey) => void;
}

export function FaqTab({ onNavigate }: FaqTabProps) {
  const { brand, copy } = siteConfig;
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section
      aria-label="Frequently Asked Questions"
      className="tab-panel-active bg-background text-text-primary"
    >
      {/* Executive Obsidian Header Band */}
      <div className="hero-bg text-on-secondary py-14 sm:py-16 px-4 sm:px-6 lg:px-8 border-b border-primary/40">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 text-primary-light text-xs font-bold uppercase tracking-[0.2em] mb-2">
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
            <span>Florida Mobile Notary Guide</span>
          </div>
          <h2 className="font-slab heading-gold-foil text-3xl sm:text-5xl font-bold [text-wrap:balance]">
            Frequently Asked Questions
          </h2>
          <div className="divider-art-deco max-w-xs mx-auto my-4" />
          <p className="text-chrome-light text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Clear answers on Florida Chapter 117 statutory fees, mileage-based mobile travel rates,
            valid signer IDs, and hospital or after-hours appointments.
          </p>
        </div>
      </div>
      <div className="chrome-divider" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
        {/* Accordion FAQ List */}
        <div className="space-y-4">
          {copy.faq.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.question}
                className={`${
                  isOpen ? 'card-chrome-enamel-featured' : 'card-chrome-enamel'
                } rounded-2xl overflow-hidden transition-all`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="font-slab text-base sm:text-lg font-bold text-secondary">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-primary shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-6 pt-1 border-t border-border/60 text-sm sm:text-base text-text-secondary leading-relaxed">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Florida Signer Preparation Checklist */}
        <div className="card-chrome-enamel rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-secondary border border-primary/40 text-primary-light shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-slab text-xl font-bold text-secondary">
                Florida Signer Preparation Checklist
              </h3>
              <p className="text-xs text-text-secondary">
                Having these items ready ensures a fast, compliant mobile notarization.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-sm text-text-secondary">
            {[
              'Unexpired government-issued photo ID (FL Driver License, State ID, U.S. Passport, or Military ID).',
              'Wait to sign your documents until Georgina is physically present to witness your signature.',
              'Ensure all blank spaces in your document are complete (do not leave empty fill-in lines).',
              'Arrange independent witnesses in advance if required by your document, or note it when booking.',
            ].map((point) => (
              <div
                key={point}
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-surface-muted/80 border border-border/70"
              >
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <span className="leading-relaxed">{point}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Obsidian CTA Banner */}
        <div className="card-navy-enamel rounded-2xl p-7 sm:p-8 text-on-secondary flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary-light">
              Still Have a Question?
            </span>
            <h3 className="font-slab text-2xl font-bold text-on-secondary mt-1">
              Talk Directly With {brand.leadNotaryName}
            </h3>
            <p className="text-sm text-chrome-light mt-1.5 leading-relaxed">
              Send an inquiry with your client account for instant email and website push updates,
              or call {brand.phoneDisplay} for urgent hospital visits across Central Florida.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('book-now')}
              className="btn-enamel-red px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4" aria-hidden="true" />
              <span>Book Online</span>
            </button>
            <a
              href={brand.phoneHref}
              className="px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-[0.14em] border border-primary/50 text-primary-light hover:bg-primary/15 transition-colors inline-flex items-center gap-2"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>{brand.phoneDisplay}</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-[0.14em] bg-white/10 text-on-secondary hover:bg-white/15 transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Send Inquiry</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
