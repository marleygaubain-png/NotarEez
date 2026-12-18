import React from 'react';
import {
  CalendarCheck,
  Lock,
  Phone,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { siteConfig, type CustomerTabKey } from '../config/siteConfig';

interface TermsOfServicePageProps {
  onNavigate: (tab: CustomerTabKey) => void;
}

const TERMS_SECTIONS = [
  {
    number: '01',
    title: 'Acceptance of Terms & Scope of Service',
    paragraphs: [
      'By accessing the NotarEez Signing Services website, scheduling a mobile notary appointment, requesting a loan signing quote, or communicating through your My Account portal, you agree to these Terms of Service. Services are provided by Georgina Aubain, a Commissioned Florida Notary Public and NNA Certified Notary Signing Agent serving Central Florida.',
    ],
  },
  {
    number: '02',
    title: 'Not an Attorney & Non-Legal Advice Disclaimer',
    paragraphs: [
      'In accordance with Chapter 117 of the Florida Statutes: "I am not an attorney licensed to practice law in the State of Florida, and I may not give legal advice or accept fees for legal advice."',
      'As an NNA Certified Notary Signing Agent, Georgina Aubain guides signers through loan and closing packages to ensure signatures, dates, initials, and notarial certificates are properly executed, but does not provide legal advice, interpret contracts, or explain loan terms. If you are unsure which notarial certificate (e.g., Acknowledgment vs. Jurat) your document requires, please confirm with the issuing agency, lender, title officer, or your legal counsel prior to the appointment.',
    ],
  },
  {
    number: '03',
    title: 'Florida Statutory Fees & Mobile Travel Fees',
    paragraphs: [
      'All standard general notary invoices itemize Florida statutory notarial act fees separately from mobile travel and convenience fees:',
    ],
    bullets: [
      'Statutory Notarial Fees (Chapter 117, Florida Statutes): $10.00 per notarial act (Acknowledgment, Jurat, Oath/Affirmation, or Certified Copy) and $30.00 for solemnizing a valid Florida marriage license.',
      'Mobile Travel & Convenience Fees: Calculated separately by driving distance from our Eagle Lake, FL dispatch area ($25 for 0–10 miles, $40 for 11–20 miles, $50 for 21–30 miles, $60 for 31–40 miles, and $60 + $1/mile beyond 40 miles), subject to confirmation for after-hours, weekend, hospital, or urgent dispatch.',
      'Loan Signing & Title Packages: Purchase closings, refinances, seller packages, HELOCs, and reverse mortgages are quoted individually via our Request a Loan Signing Quote form based on package size, e-doc printing, scan-backs, and FedEx/UPS courier drops.',
    ],
  },
  {
    number: '04',
    title: 'Signer Eligibility, Identification & Refusal of Service',
    paragraphs: [
      'To complete any notarization legally in the State of Florida, all required signers must meet the following statutory conditions at the appointment:',
    ],
    bullets: [
      'Physical Presence & Unexpired ID: Every signer must appear in person with a valid, unexpired government-issued photo identification (Florida Driver License, State ID, U.S. Passport, or U.S. Military ID).',
      'Unsigned, Complete Documents: Do not sign documents before the notary arrives unless specifically instructed on an Acknowledgment; all blank fill-in spaces in the document body must be completed prior to notarization.',
      'Alertness & Willingness: Signers (including hospital and nursing home patients) must be awake, lucid, able to communicate directly with the notary, and signing willingly without coercion.',
      'Witnesses: If your document requires subscribing witnesses (such as deeds, wills, or powers of attorney), please arrange qualified independent witnesses ahead of time or note the request during booking.',
      'Right to Decline: Florida law requires a notary public to decline notarization if identity, mental competence, willingness, or legal requirements cannot be verified. When a mobile trip is dispatched in good faith, the itemized mobile travel fee remains payable even if a signing cannot proceed due to missing ID, incomplete paperwork, or signer unavailability.',
    ],
  },
  {
    number: '05',
    title: 'Booking Confirmation, Payments & Cancellations',
    paragraphs: [
      'Submitting an online booking creates a request ("Pending Review") until Georgina Aubain verifies availability and confirms or sends a final travel quote. An hourly time slot is locked once the booking is accepted (and, where applicable, payment verification is completed).',
      'We accept cash in person as well as verified peer-to-peer payment options listed in your portal (such as Zelle, Cash App, Venmo, PayPal, or Chime Pay Anyone). If you need to reschedule or cancel an appointment, please cancel via My Account or call/message 407-864-0625 as early as possible so your reserved mobile dispatch slot can be released.',
    ],
  },
  {
    number: '06',
    title: 'Chapter 117-Compliant "Get $10, Give $10" Referral Program',
    paragraphs: [
      'Registered clients receive a personal referral code to share with friends and family. To remain strictly compliant with Florida Statutes Chapter 117:',
    ],
    bullets: [
      'Travel Fee Application Only: Every $10.00 new-client referral discount and every $10.00 earned travel credit applies exclusively toward the itemized Mobile Travel/Convenience Fee—never to discount, reduce, or alter the $10.00 / $30.00 statutory Florida notarial act fees.',
      'Eligibility: New-client referral discounts apply only to first-time bookings and cannot be applied to your own appointments (self-referrals are automatically blocked).',
      'Credit Earning & Payouts: The referrer earns $10.00 in Travel Credit only after the referred booking is marked Completed. Once a client’s available Travel Credit balance reaches $30.00 or more, they may request a payout (Digital Gift Card, Zelle, or Cash App) or apply credit toward future mobile travel fees.',
    ],
  },
  {
    number: '07',
    title: 'Portal Communications, Izzy Assistant & Limitation of Liability',
    paragraphs: [
      'By creating an account or submitting a booking/inquiry, you consent to receive transactional emails, portal messages, and optional browser push updates regarding your appointment status. Izzy, our on-site FAQ assistant, provides general informational guidance only—responses from Izzy do not constitute legal advice or a guaranteed appointment confirmation until confirmed by Georgina Aubain.',
      'To the fullest extent permitted by Florida law, NotarEez Signing Services’ liability for any claim arising from website use or scheduled services is limited to the fees actually paid for the specific appointment. These Terms are governed by the laws of the State of Florida, with venue in Polk County, Florida.',
    ],
  },
];

export function TermsOfServicePage({ onNavigate }: TermsOfServicePageProps) {
  const { brand } = siteConfig;

  return (
    <section
      aria-label="Terms of Service"
      className="tab-panel-active bg-background text-text-primary"
    >
      {/* Executive Obsidian Header Band */}
      <div className="hero-bg text-on-secondary py-14 sm:py-16 px-4 sm:px-6 lg:px-8 border-b border-primary/40">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 text-primary-light text-xs font-bold uppercase tracking-[0.2em] mb-2">
            <Scale className="w-4 h-4" aria-hidden="true" />
            <span>Florida Chapter 117 &amp; Service Agreement</span>
          </div>
          <h1 className="font-slab heading-gold-foil text-3xl sm:text-5xl font-bold [text-wrap:balance]">
            Terms of Service
          </h1>
          <div className="divider-art-deco max-w-xs mx-auto my-4" />
          <p className="text-chrome-light text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Service terms, Florida statutory fee disclosures, mobile dispatch policies, and
            referral program rules for {brand.fullName}.
          </p>
          <p className="text-xs text-chrome-light/80 mt-4 font-mono tabular-nums">
            Effective Date: December 17, 2026 · Central Florida · {brand.leadNotaryName}
          </p>
        </div>
      </div>
      <div className="chrome-divider" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-6">
        {TERMS_SECTIONS.map((sec) => (
          <article
            key={sec.number}
            className="card-chrome-enamel rounded-2xl p-6 sm:p-8 space-y-4"
          >
            <h2 className="font-slab text-xl sm:text-2xl font-bold text-secondary">
              {sec.number}. {sec.title}
            </h2>
            <div className="space-y-3 text-sm sm:text-[15px] text-text-secondary leading-relaxed">
              {sec.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            {sec.bullets && (
              <ul className="space-y-2.5 pt-1 text-sm text-text-secondary">
                {sec.bullets.map((bullet) => (
                  <li
                    key={bullet}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-surface-muted/80 border border-border/70 leading-relaxed"
                  >
                    <ShieldCheck
                      className="w-4 h-4 text-primary shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}

        {/* Bottom Cross-Link & Booking CTA */}
        <div className="card-navy-enamel rounded-2xl p-7 sm:p-8 text-on-secondary flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary-light">
              Questions About Our Terms?
            </span>
            <h2 className="font-slab text-2xl font-bold text-on-secondary">
              Ready to Schedule or Need Clarification?
            </h2>
            <p className="text-sm text-chrome-light leading-relaxed">
              Reach out directly at{' '}
              <a
                href={`mailto:${brand.email}`}
                className="text-primary-light underline hover:text-on-secondary"
              >
                {brand.email}
              </a>{' '}
              or call{' '}
              <a
                href={brand.phoneHref}
                className="text-primary-light font-mono tabular-nums underline hover:text-on-secondary"
              >
                {brand.phoneDisplay}
              </a>
              .
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('privacy')}
              className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-[0.14em] border border-primary/50 text-primary-light hover:bg-primary/15 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Privacy Policy</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('book-now')}
              className="btn-enamel-red px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <CalendarCheck className="w-4 h-4" aria-hidden="true" />
              <span>Book Online</span>
            </button>
            <a
              href={brand.phoneHref}
              className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-[0.14em] bg-white/10 text-on-secondary hover:bg-white/15 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>{brand.phoneDisplay}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default TermsOfServicePage;
