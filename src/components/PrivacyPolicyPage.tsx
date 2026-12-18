import React from 'react';
import {
  ArrowRight,
  CalendarCheck,
  FileText,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { siteConfig, type CustomerTabKey } from '../config/siteConfig';

interface PrivacyPolicyPageProps {
  onNavigate: (tab: CustomerTabKey) => void;
}

const PRIVACY_SECTIONS = [
  {
    number: '01',
    title: 'Information We Collect',
    paragraphs: [
      'When you request a mobile notarization, submit a loan signing quote inquiry, create a client account, or message Georgina Aubain through NotarEez Signing Services, we collect only the information needed to coordinate and fulfill your appointment.',
    ],
    bullets: [
      'Contact & Identity Details: Full name, email address, phone number, and title company or agency details (for loan signing requests).',
      'Signing Location & Mileage Data: Street address, city, ZIP code, venue type (home, office, hospital, nursing home, or custom location), and driving distance computed from our Central Florida dispatch hub to calculate your travel fee.',
      'Appointment & Document Metadata: Requested notarial act type, quantity of signatures/acts, preferred date and time slot, and optional signing notes.',
      'Account, Messaging & Referral Data: Firebase Authentication account identifiers, direct 1-on-1 portal messages, saved signing profiles stored in your browser, referral codes used or earned, and payout destination preferences (Zelle, Cash App, or digital gift card) when redeeming eligible travel credits.',
    ],
  },
  {
    number: '02',
    title: 'Notarial Confidentiality & Government ID Inspection',
    paragraphs: [
      'Your privacy during sensitive personal, medical, real estate, and legal signings is fundamental to our practice. Under Chapter 117 of the Florida Statutes, each signer must present a valid, unexpired government-issued photo ID in person at the time of notarization.',
      'We inspect photo identification in person strictly to verify identity as required by Florida law. We do not ask you to upload photos of your driver license, passport, or Social Security number through our online booking forms or chat window. Please never send confidential financial account numbers, medical charts, or full Social Security numbers through website forms or messaging.',
    ],
  },
  {
    number: '03',
    title: 'How We Use Your Information',
    paragraphs: [
      'We use your information exclusively to deliver accurate, timely mobile notary and NNA Certified Notary Signing Agent services across Central Florida:',
    ],
    bullets: [
      'Calculating transparent Florida statutory act fees and distance-based mobile travel fees upfront.',
      'Reviewing, confirming, and locking hourly appointment slots, as well as sharing real-time arrival/ETA updates.',
      'Maintaining your persistent 1-on-1 direct conversation history with Georgina Aubain inside My Account.',
      'Sending transactional booking confirmations, quote updates, direct message alerts, and itemized Florida receipts via email and optional browser push notifications.',
      'Tracking valid "Get $10, Give $10" referral discounts and travel-credit balances strictly toward eligible mobile travel fees.',
    ],
  },
  {
    number: '04',
    title: 'Infrastructure Providers & No Data Selling',
    paragraphs: [
      'NotarEez Signing Services never sells, rents, or trades your personal information, email address, or phone number to third-party marketers or lead brokers.',
      'To operate our booking portal securely, limited data is processed by trusted service providers strictly on our behalf:',
    ],
    bullets: [
      'Google Firebase (Firestore & Authentication): Stores client accounts, booking statuses, loan signing inquiries, referral records, and persistent direct messages.',
      'Resend Email Delivery: Delivers transactional booking confirmations, travel quotes, itemized receipts, and message notifications.',
      'Google Maps Routes API: Estimates driving mileage from our Eagle Lake, FL dispatch area to your signing address so travel fees are accurate.',
      'Izzy Virtual FAQ Assistant (Gemini AI): Answers general questions about Florida notary rules, fees, and preparation. Do not enter sensitive personal or legal document text into the FAQ chat widget.',
    ],
  },
  {
    number: '05',
    title: 'Payment References & Financial Security',
    paragraphs: [
      'When you choose to submit notice of an online payment (such as Zelle, Cash App, Venmo, PayPal, or Chime Pay Anyone) or pay in person, NotarEez Signing Services only stores the payment method name, amount, timestamp, and optional transaction confirmation reference you provide. We never collect, view, or store raw credit card numbers or bank login credentials on this website.',
    ],
  },
  {
    number: '06',
    title: 'Browser Storage, Data Retention & Your Choices',
    paragraphs: [
      'Our web application uses browser storage (localStorage) to remember saved 1-click signing locations, offline appointment backups, notification preferences, and interface continuity. You may clear your browser storage at any time.',
      'Booking, receipt, and direct message records are retained to provide continuity across repeat signings and comply with Florida notarial recordkeeping obligations. You may request corrections or deletion of non-statutory portal account data at any time by contacting us directly.',
    ],
  },
];

export function PrivacyPolicyPage({ onNavigate }: PrivacyPolicyPageProps) {
  const { brand } = siteConfig;

  return (
    <section
      aria-label="Privacy Policy"
      className="tab-panel-active bg-background text-text-primary"
    >
      {/* Executive Obsidian Header Band */}
      <div className="hero-bg text-on-secondary py-14 sm:py-16 px-4 sm:px-6 lg:px-8 border-b border-primary/40">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 text-primary-light text-xs font-bold uppercase tracking-[0.2em] mb-2">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>Client Confidentiality &amp; Data Protection</span>
          </div>
          <h1 className="font-slab heading-gold-foil text-3xl sm:text-5xl font-bold [text-wrap:balance]">
            Privacy Policy
          </h1>
          <div className="divider-art-deco max-w-xs mx-auto my-4" />
          <p className="text-chrome-light text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            How {brand.fullName} protects your personal contact details, signing locations,
            and direct communications across Central Florida.
          </p>
          <p className="text-xs text-chrome-light/80 mt-4 font-mono tabular-nums">
            Effective Date: December 17, 2026 · Owner: {brand.leadNotaryName} · Central Florida
          </p>
        </div>
      </div>
      <div className="chrome-divider" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-6">
        {PRIVACY_SECTIONS.map((sec) => (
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

        {/* Contact & Cross-Link Card */}
        <div className="card-navy-enamel rounded-2xl p-7 sm:p-8 text-on-secondary flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary-light">
              Privacy Questions or Data Requests
            </span>
            <h2 className="font-slab text-2xl font-bold text-on-secondary">
              Contact {brand.leadNotaryName}
            </h2>
            <p className="text-sm text-chrome-light leading-relaxed">
              To review, update, or request removal of your portal account information, email{' '}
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
              onClick={() => onNavigate('terms')}
              className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-[0.14em] border border-primary/50 text-primary-light hover:bg-primary/15 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4" aria-hidden="true" />
              <span>Terms of Service</span>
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
              href={`mailto:${brand.email}`}
              className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-[0.14em] bg-white/10 text-on-secondary hover:bg-white/15 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
              <span>Email Support</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PrivacyPolicyPage;
