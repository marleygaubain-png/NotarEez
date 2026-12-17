import React, { useEffect, useState } from 'react';
import {
  Award,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Info,
  Mail,
  MapPin,
  Phone,
  Printer,
  ScanLine,
  Truck,
  User,
  X,
} from 'lucide-react';
import type {
  ClientUserProfile,
  ContactInquiry,
  LoanSigningQuoteDetails,
  LoanSigningType,
} from '../types';

interface LoanSigningQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInquiryCreated: (inquiry: ContactInquiry) => void;
  currentUser: ClientUserProfile | null;
  onGoToAppointments?: () => void;
}

const SIGNING_TYPES: LoanSigningType[] = [
  'Purchase',
  'Refinance',
  'Seller Package',
  'HELOC',
  'Reverse Mortgage',
  'Other',
];

export default function LoanSigningQuoteModal({
  isOpen,
  onClose,
  onInquiryCreated,
  currentUser,
  onGoToAppointments,
}: LoanSigningQuoteModalProps) {
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [signingType, setSigningType] = useState<LoanSigningType>('Purchase');
  const [targetDate, setTargetDate] = useState('');
  const [targetTime, setTargetTime] = useState('');
  const [cityZip, setCityZip] = useState('');
  const [eDocsPrintingNeeded, setEDocsPrintingNeeded] = useState(true);
  const [scanBacksRequired, setScanBacksRequired] = useState(true);
  const [courierDrop, setCourierDrop] = useState(false);
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      setContactName((prev) => prev || currentUser.name || '');
      setEmail((prev) => prev || currentUser.email || '');
      setPhone((prev) => prev || currentUser.phone || '');
    }
  }, [currentUser]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resetAndClose = () => {
    setSubmittedId(null);
    setFormError(null);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!companyName.trim() || !contactName.trim() || !email.trim() || !phone.trim()) {
      setFormError('Please fill in Company/Title Agency Name, Contact Name, Email, and Phone.');
      return;
    }

    const inquiryId = 'INQ-' + Math.floor(100000 + Math.random() * 900000);
    const details: LoanSigningQuoteDetails = {
      companyName: companyName.trim(),
      contactName: contactName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      signingType,
      targetDate: targetDate.trim(),
      targetTime: targetTime.trim(),
      cityZip: cityZip.trim(),
      eDocsPrintingNeeded,
      scanBacksRequired,
      courierDrop,
      additionalNotes: additionalNotes.trim() || undefined,
    };

    const reqFlags = [
      eDocsPrintingNeeded ? 'E-Docs / Printing Needed' : null,
      scanBacksRequired ? 'Scan-Backs Required' : null,
      courierDrop ? 'FedEx/UPS Courier Drop' : null,
    ].filter(Boolean);

    const formattedMessage = [
      `[Loan Signing Quote Request (NNA)]`,
      `Company / Title Agency: ${details.companyName}`,
      `Signing Type: ${details.signingType}`,
      `Target Date & Time: ${details.targetDate || 'Flexible'} ${details.targetTime || ''}`.trim(),
      `Signing City / ZIP: ${details.cityZip || 'TBD'}`,
      `Print & Scan Requirements: ${reqFlags.length > 0 ? reqFlags.join(', ') : 'None specified'}`,
      details.additionalNotes ? `Notes: ${details.additionalNotes}` : null,
    ]
      .filter(Boolean)
      .join(' | ');

    const newInquiry: ContactInquiry = {
      id: inquiryId,
      userId: currentUser?.uid,
      inquiryType: 'loan_signing_quote',
      name: `${details.contactName} (${details.companyName})`,
      email: details.email,
      phone: details.phone,
      message: formattedMessage,
      loanSigningDetails: details,
      createdAt: new Date().toISOString(),
      unreadByOwnerCount: 0,
      unreadByClientCount: 0,
    };

    onInquiryCreated(newInquiry);
    setSubmittedId(inquiryId);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-secondary/80 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loan-signing-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) resetAndClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto card-chrome-enamel text-text-primary shadow-2xl">
        {/* Top Obsidian Header Bar */}
        <div className="sticky top-0 z-10 navy-enamel-bar text-on-secondary px-5 sm:px-6 py-4 border-b-2 border-primary flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/50 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-primary-light" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="font-condensed text-[11px] font-bold uppercase tracking-[0.16em] text-primary-light truncate">
                NNA Certified Notary Signing Agent
              </p>
              <h2
                id="loan-signing-modal-title"
                className="font-slab text-lg sm:text-xl font-bold text-on-secondary truncate"
              >
                Request a Loan Signing Quote
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close modal"
            className="p-2 rounded-lg border border-primary/40 bg-secondary-light hover:bg-secondary text-chrome-light hover:text-primary-light transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submittedId ? (
          <div className="p-6 sm:p-8 text-center space-y-5">
            <div className="w-14 h-14 mx-auto rounded-full bg-success-surface border border-success-border flex items-center justify-center text-success-ink">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <span className="badge-navy-chrome inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px]">
                Loan Signing Quote (NNA) · {submittedId}
              </span>
              <h3 className="font-slab text-2xl font-bold text-secondary">
                Loan Signing Quote Request Sent
              </h3>
              <p className="text-sm text-text-secondary max-w-md mx-auto leading-relaxed">
                Thank you, <strong>{contactName}</strong>! Georgina has received your closing
                quote request for <strong>{companyName}</strong> and will respond promptly via
                email and the Owner Dispatch Portal.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-surface-muted border border-border-theme text-left text-xs space-y-1.5 max-w-md mx-auto">
              <p>
                <strong>Signing Type:</strong> {signingType}
              </p>
              <p>
                <strong>Location:</strong> {cityZip || 'Central Florida'}
              </p>
              <p>
                <strong>Target Window:</strong> {targetDate || 'Flexible'} {targetTime}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {onGoToAppointments && (
                <button
                  type="button"
                  onClick={() => {
                    resetAndClose();
                    onGoToAppointments();
                  }}
                  className="btn-enamel-navy px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-primary-light cursor-pointer"
                >
                  Open My Account &amp; Chat
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSubmittedId(null);
                  setAdditionalNotes('');
                  onClose();
                }}
                className="btn-enamel-red px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 sm:p-7 space-y-5">
            <div className="p-3.5 rounded-xl bg-surface-muted border border-border-theme text-xs text-text-secondary flex items-start gap-2.5">
              <Briefcase className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">
                Dedicated desk for <strong>Title Companies, Escrow Officers, Lenders &amp; Realtors</strong>.
                Loan signings are quoted custom based on package complexity, printing, scan-backs, and
                courier drop requirements—separate from standard $10/act bookings.
              </p>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-error-surface border border-error-border text-xs font-semibold text-error-ink">
                {formError}
              </div>
            )}

            {/* Company & Contact */}
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-extrabold uppercase tracking-wide text-text-secondary mb-1">
                  Company / Title Agency Name *
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-primary absolute left-3 top-3.5 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g., First American Title, Prestige Escrow, Cornerstone Lending"
                    className="input-vellum w-full pl-9 pr-3.5 py-2.5 text-sm min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wide text-text-secondary mb-1">
                  Contact Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-primary absolute left-3 top-3.5 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Your Full Name"
                    className="input-vellum w-full pl-9 pr-3.5 py-2.5 text-sm min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wide text-text-secondary mb-1">
                  Phone Number *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-primary absolute left-3 top-3.5 pointer-events-none" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(407) 555-0199"
                    className="input-vellum w-full pl-9 pr-3.5 py-2.5 text-sm font-mono min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wide text-text-secondary mb-1">
                  Contact Email *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-primary absolute left-3 top-3.5 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="escrow@titlecompany.com"
                    className="input-vellum w-full pl-9 pr-3.5 py-2.5 text-sm min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wide text-text-secondary mb-1">
                  Signing Type *
                </label>
                <div className="relative">
                  <FileSpreadsheet className="w-4 h-4 text-primary absolute left-3 top-3.5 pointer-events-none" />
                  <select
                    value={signingType}
                    onChange={(e) => setSigningType(e.target.value as LoanSigningType)}
                    className="input-vellum w-full pl-9 pr-3.5 py-2.5 text-sm font-semibold min-h-[44px]"
                  >
                    {SIGNING_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wide text-text-secondary mb-1">
                  Target Signing Date
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-primary absolute left-3 top-3.5 pointer-events-none" />
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="input-vellum w-full pl-9 pr-3.5 py-2.5 text-sm min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wide text-text-secondary mb-1">
                  Target Time / Window
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 text-primary absolute left-3 top-3.5 pointer-events-none" />
                  <input
                    type="text"
                    value={targetTime}
                    onChange={(e) => setTargetTime(e.target.value)}
                    placeholder="e.g., 2:00 PM EST or Afternoon"
                    className="input-vellum w-full pl-9 pr-3.5 py-2.5 text-sm min-h-[44px]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-extrabold uppercase tracking-wide text-text-secondary mb-1">
                  Signing City / Zip Code
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-primary absolute left-3 top-3.5 pointer-events-none" />
                  <input
                    type="text"
                    value={cityZip}
                    onChange={(e) => setCityZip(e.target.value)}
                    placeholder="e.g., Winter Haven, FL 33880 or Kissimmee 34741"
                    className="input-vellum w-full pl-9 pr-3.5 py-2.5 text-sm min-h-[44px]"
                  />
                </div>
              </div>
            </div>

            {/* Print & Scan-Back Requirements */}
            <div className="space-y-2">
              <p className="block text-xs font-extrabold uppercase tracking-wide text-text-secondary">
                Print, Scan-Back &amp; Courier Requirements
              </p>
              <div className="grid sm:grid-cols-3 gap-2.5">
                <label
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    eDocsPrintingNeeded
                      ? 'bg-[#FAF4E6] border-primary text-secondary'
                      : 'bg-surface border-border-theme text-text-secondary'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={eDocsPrintingNeeded}
                    onChange={(e) => setEDocsPrintingNeeded(e.target.checked)}
                    className="accent-[#B58B2E] w-4 h-4"
                  />
                  <Printer className="w-4 h-4 text-primary shrink-0" />
                  <span>E-Docs / Printing Needed</span>
                </label>

                <label
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    scanBacksRequired
                      ? 'bg-[#FAF4E6] border-primary text-secondary'
                      : 'bg-surface border-border-theme text-text-secondary'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={scanBacksRequired}
                    onChange={(e) => setScanBacksRequired(e.target.checked)}
                    className="accent-[#B58B2E] w-4 h-4"
                  />
                  <ScanLine className="w-4 h-4 text-primary shrink-0" />
                  <span>Scan-Backs Required</span>
                </label>

                <label
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    courierDrop
                      ? 'bg-[#FAF4E6] border-primary text-secondary'
                      : 'bg-surface border-border-theme text-text-secondary'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={courierDrop}
                    onChange={(e) => setCourierDrop(e.target.checked)}
                    className="accent-[#B58B2E] w-4 h-4"
                  />
                  <Truck className="w-4 h-4 text-primary shrink-0" />
                  <span>FedEx / UPS Drop</span>
                </label>
              </div>
            </div>

            {/* Additional Notes */}
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wide text-text-secondary mb-1">
                Additional Notes <span className="font-normal">(Optional)</span>
              </label>
              <textarea
                rows={3}
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                placeholder="Page count estimate, witness requirements, signer count, funding cutoffs, or special instructions..."
                className="input-vellum w-full px-3.5 py-2.5 text-sm resize-y"
              />
            </div>

            <div className="p-3 rounded-xl bg-warning-surface border border-warning-border flex items-start gap-2 text-[11px] text-warning-ink">
              <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                As a Notary Signing Agent, I guide signers through loan documents but do not provide legal advice or explain loan terms.
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={resetAndClose}
                className="px-5 py-3 rounded-xl border border-border-theme bg-surface-muted hover:bg-surface text-xs font-bold uppercase tracking-wider text-text-secondary cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 btn-enamel-red py-3.5 px-5 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Briefcase className="w-4 h-4" aria-hidden="true" />
                <span>Submit Loan Signing Quote Request</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
