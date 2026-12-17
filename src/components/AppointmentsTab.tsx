import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  Building,
  Calendar,
  CalendarCheck,
  Car,
  CheckCircle2,
  Clock,
  FileText,
  Home,
  Info,
  Landmark,
  Lock,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  CanonicalBookingStatus,
  NOTARY_SERVICES,
  STATUS_META,
  TRAVEL_BRACKETS,
  TRAVEL_OPTIONS,
  normalizeBookingStatus,
  type Booking,
} from '../types';
import {
  siteConfig,
  type BookingPrefill,
  type SavedSigningProfile,
} from '../config/siteConfig';
import type { AccountSubTabIntent } from './Header';
import { BookingChatPanel } from './BookingChatPanel';

interface AppointmentsTabProps {
  activeSubTab: AccountSubTabIntent;
  onSelectSubTab: (sub: AccountSubTabIntent) => void;
  bookings: Booking[];
  recentBookingIds: string[];
  savedProfiles: SavedSigningProfile[];
  onSaveProfile: (profile: SavedSigningProfile) => void;
  onDeleteProfile: (id: string) => void;
  onBookWithProfile: (prefill: BookingPrefill) => void;
  onBookNow: () => void;
  highlightBookingId?: string | null;
  onApproveQuote: (booking: Booking) => Promise<void>;
  onDeclineQuote: (booking: Booking) => Promise<void>;
  onCancelBooking: (booking: Booking) => Promise<void>;
  onSendChatMessage: (
    booking: Booking,
    text: string,
    senderRole: 'owner' | 'client',
    senderName: string
  ) => Promise<void>;
  onMarkChatRead: (bookingId: string, viewerRole: 'owner' | 'client') => void;
}

const PROGRESS_STEPS: Array<{ key: CanonicalBookingStatus; label: string }> = [
  { key: 'pending_review', label: 'Pending' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'en_route', label: 'En Route' },
  { key: 'arrived', label: 'Arrived' },
  { key: 'completed', label: 'Completed' },
];

function getProgressStepIndex(status: CanonicalBookingStatus): number {
  switch (status) {
    case 'pending_review':
    case 'quote_sent':
      return 0;
    case 'accepted':
      return 1;
    case 'en_route':
      return 2;
    case 'arrived':
      return 3;
    case 'completed':
      return 4;
    case 'cancelled':
      return -1;
  }
}

function getClientStatusBadge(status: CanonicalBookingStatus): {
  label: string;
  classes: string;
} {
  switch (status) {
    case 'pending_review':
      return {
        label: 'Pending Review',
        classes: 'bg-warning-surface text-warning border-warning-border',
      };
    case 'quote_sent':
      return {
        label: 'Quote Ready — Action Needed',
        classes: 'bg-[#1E1A11] text-[#F2DC9B] border-[#C9A243]',
      };
    case 'accepted':
      return {
        label: 'Accepted & Slot Locked',
        classes: 'bg-success-surface text-success border-success-border',
      };
    case 'en_route':
      return {
        label: 'Georgina is En Route',
        classes: 'bg-info-surface text-info border-info-border',
      };
    case 'arrived':
      return {
        label: 'Arrived on Location',
        classes: 'bg-[#172554] text-[#93C5FD] border-[#3B82F6]',
      };
    case 'completed':
      return {
        label: 'Completed — Receipt Sent',
        classes: 'bg-[#064E3B] text-[#A7F3D0] border-[#10B981]',
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        classes: 'bg-error-surface text-error border-error-border',
      };
  }
}

export function AppointmentsTab({
  activeSubTab,
  onSelectSubTab,
  bookings,
  recentBookingIds,
  savedProfiles,
  onSaveProfile,
  onDeleteProfile,
  onBookWithProfile,
  onBookNow,
  highlightBookingId,
  onApproveQuote,
  onDeclineQuote,
  onCancelBooking,
  onSendChatMessage,
  onMarkChatRead,
}: AppointmentsTabProps) {
  const [lookupQuery, setLookupQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Per-booking interactive state (chat toggle, inline cancel confirmation, busy)
  const [openChatIds, setOpenChatIds] = useState<Record<string, boolean>>({});
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  // Saved Signing Details form
  const [label, setLabel] = useState('');
  const [locationType, setLocationType] = useState('home');
  const [streetAddress, setStreetAddress] = useState('');
  const [city, setCity] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [distanceBracketId, setDistanceBracketId] = useState('under_10');
  const [defaultServiceId, setDefaultServiceId] = useState(NOTARY_SERVICES[0].id);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [notes, setNotes] = useState('');

  // Match live Firestore bookings for this browser's recent IDs, deep-link highlight ID, OR lookup query
  const visibleBookings = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    if (q) {
      return bookings.filter((b) => {
        const idMatch = b.id.toLowerCase().includes(q);
        const emailMatch = b.clientEmail.toLowerCase().includes(q);
        const phoneDigits = b.clientPhone.replace(/\D/g, '');
        const queryDigits = q.replace(/\D/g, '');
        const phoneMatch =
          queryDigits.length >= 4 && phoneDigits.includes(queryDigits);
        const nameMatch = b.clientName.toLowerCase().includes(q);
        return idMatch || emailMatch || phoneMatch || nameMatch;
      });
    }
    return bookings.filter(
      (b) => recentBookingIds.includes(b.id) || (highlightBookingId && b.id === highlightBookingId)
    );
  }, [bookings, recentBookingIds, lookupQuery, highlightBookingId]);

  const handleAddProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !streetAddress.trim() || !city.trim()) return;

    const newProfile: SavedSigningProfile = {
      id: 'PROF-' + Date.now().toString(36).toUpperCase(),
      label: label.trim(),
      locationType,
      streetAddress: streetAddress.trim(),
      city: city.trim(),
      zipCode: zipCode.trim(),
      distanceBracketId,
      defaultServiceId,
      contactName: contactName.trim(),
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    onSaveProfile(newProfile);
    setLabel('');
    setStreetAddress('');
    setCity('');
    setZipCode('');
    setContactName('');
    setContactEmail('');
    setContactPhone('');
    setNotes('');
    setShowAddForm(false);
  };

  const getVenueIcon = (id: string) => {
    switch (id) {
      case 'office':
        return <Building className="w-4 h-4 text-primary" aria-hidden="true" />;
      case 'hospital':
        return <Info className="w-4 h-4 text-primary" aria-hidden="true" />;
      case 'nursing_home':
        return <Landmark className="w-4 h-4 text-primary" aria-hidden="true" />;
      default:
        return <Home className="w-4 h-4 text-primary" aria-hidden="true" />;
    }
  };

  return (
    <section
      aria-label="My Appointments and Saved Signing Details"
      className="tab-panel-active bg-background text-text-primary"
    >
      {/* Obsidian Header Band */}
      <div className="hero-bg text-on-secondary py-12 sm:py-14 px-4 sm:px-6 lg:px-8 border-b border-primary/40">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="font-condensed uppercase text-primary-light font-bold text-xs tracking-[0.2em]">
              Client Signing Portal
            </p>
            <h2 className="font-slab heading-gold-foil text-3xl sm:text-4xl font-bold mt-1.5">
              My Appointments &amp; Saved Signing Details
            </h2>
            <p className="text-chrome-light text-sm mt-2 max-w-2xl leading-relaxed">
              Track live dispatch updates as Georgina heads your way, approve updated travel quotes
              in one tap, message Georgina directly, or save addresses for 1-click rebooking.
            </p>
          </div>

          <button
            type="button"
            onClick={onBookNow}
            className="btn-enamel-red px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4" aria-hidden="true" />
            <span>Book New Signing</span>
          </button>
        </div>
      </div>
      <div className="chrome-divider" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        {/* Sub-tab Switcher */}
        <div className="flex flex-wrap items-center gap-3 mb-8">
          <button
            type="button"
            onClick={() => onSelectSubTab('appointments')}
            className={`px-5 py-3 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'appointments'
                ? 'btn-enamel-navy text-primary-light'
                : 'card-chrome-enamel text-text-primary hover:border-primary'
            }`}
          >
            <Calendar className="w-4 h-4" aria-hidden="true" />
            <span>My Appointments</span>
            {visibleBookings.length > 0 && (
              <span className="ml-1 px-2 py-0.5 rounded-full text-[11px] font-mono bg-primary text-on-primary font-extrabold">
                {visibleBookings.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectSubTab('saved')}
            className={`px-5 py-3 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'saved'
                ? 'btn-enamel-navy text-primary-light'
                : 'card-chrome-enamel text-text-primary hover:border-primary'
            }`}
          >
            <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
            <span>Saved Signing Details</span>
            {savedProfiles.length > 0 && (
              <span className="ml-1 px-2 py-0.5 rounded-full text-[11px] font-mono bg-primary text-on-primary font-extrabold">
                {savedProfiles.length}
              </span>
            )}
          </button>
        </div>

        {/* SUB-TAB 1: MY APPOINTMENTS */}
        {activeSubTab === 'appointments' && (
          <div className="space-y-6">
            {/* Lookup Bar */}
            <div className="card-chrome-enamel rounded-2xl p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-slab text-lg font-bold text-secondary">
                    Look Up Your Appointment
                  </h3>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Enter your booking reference (e.g.{' '}
                    <span className="font-mono font-semibold">BK-123456</span>), email address, or
                    phone number to see live status, approve quotes, or chat with Georgina.
                  </p>
                </div>
                <div className="relative w-full sm:w-80">
                  <Search
                    className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={lookupQuery}
                    onChange={(e) => setLookupQuery(e.target.value)}
                    placeholder="Booking #, email, or phone..."
                    className="input-vellum w-full pl-10 pr-4 py-2.5 text-sm min-h-[44px]"
                  />
                </div>
              </div>
            </div>

            {visibleBookings.length === 0 ? (
              <div className="card-chrome-enamel rounded-2xl p-10 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-secondary border border-primary/50 text-primary-light flex items-center justify-center mx-auto">
                  <CalendarCheck className="w-7 h-7" aria-hidden="true" />
                </div>
                <h3 className="font-slab text-xl font-bold text-secondary">
                  {lookupQuery.trim()
                    ? 'No Matching Appointments Found'
                    : 'No Recent Appointments on This Device'}
                </h3>
                <p className="text-sm text-text-secondary max-w-md mx-auto leading-relaxed">
                  {lookupQuery.trim()
                    ? `We couldn't find a booking matching "${lookupQuery}". Double-check your booking reference or call Georgina directly at ${siteConfig.brand.phoneDisplay}.`
                    : 'Appointments you book on this device automatically appear here with live dispatch tracking, quote approvals, and 2-way chat. You can also look up any booking above using your email or confirmation #.'}
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={onBookNow}
                    className="btn-enamel-red px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Schedule a Notarization</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <a
                    href={siteConfig.brand.phoneHref}
                    className="btn-enamel-navy px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 text-primary-light"
                  >
                    <Phone className="w-4 h-4" aria-hidden="true" />
                    <span>{siteConfig.brand.phoneDisplay}</span>
                  </a>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {visibleBookings.map((booking) => {
                  const status = normalizeBookingStatus(booking.status);
                  const srv = NOTARY_SERVICES.find((s) => s.id === booking.serviceId);
                  const loc = TRAVEL_OPTIONS.find((l) => l.id === booking.locationType);
                  const badge = getClientStatusBadge(status);
                  const isHighlighted = highlightBookingId === booking.id;
                  const stepIdx = getProgressStepIndex(status);
                  const needsQuoteApproval =
                    status === 'quote_sent' || booking.pendingQuote?.status === 'pending';
                  const unreadClient = booking.unreadByClientCount || 0;
                  const isChatOpen = Boolean(openChatIds[booking.id]);
                  const isBusy = busyBookingId === booking.id;
                  const canCancel = status !== 'completed' && status !== 'cancelled';

                  return (
                    <article
                      key={booking.id}
                      className={`${
                        isHighlighted || needsQuoteApproval
                          ? 'card-chrome-enamel-featured'
                          : 'card-chrome-enamel'
                      } rounded-2xl p-5 sm:p-7 space-y-5`}
                    >
                      {/* Top Header */}
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border/70">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-primary tracking-wider">
                              #{booking.id}
                            </span>
                            {booking.slotLocked && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-success">
                                <Lock className="w-3 h-3" /> Hourly Slot Locked
                              </span>
                            )}
                          </div>
                          <h3 className="font-slab text-xl font-bold text-secondary mt-0.5">
                            {srv?.name || 'Mobile Notarial Act'}
                          </h3>
                          <p className="text-xs text-text-secondary">
                            {booking.quantity} notarial act{booking.quantity > 1 ? 's' : ''} ·{' '}
                            {loc?.name || booking.locationType}
                          </p>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      {/* 1. LIVE VISUAL STATUS PROGRESS BAR */}
                      {status === 'cancelled' ? (
                        <div className="p-4 rounded-xl bg-error-surface border border-error-border text-error text-xs sm:text-sm flex items-center gap-2.5">
                          <XCircle className="w-5 h-5 shrink-0" />
                          <div>
                            <p className="font-bold">This appointment has been cancelled.</p>
                            <p className="text-xs opacity-90">
                              The time slot has been released. You may schedule a new appointment
                              anytime.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="p-4 rounded-xl bg-[#0F131B] border border-primary/35 space-y-3">
                          <div className="flex items-center justify-between text-[11px] text-chrome-light">
                            <span className="font-bold uppercase tracking-wider text-primary-light">
                              Live Dispatch Status
                            </span>
                            <span>{STATUS_META[status].description}</span>
                          </div>
                          <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                            {PROGRESS_STEPS.map((st, idx) => {
                              const isDone = idx < stepIdx;
                              const isCurrent = idx === stepIdx;
                              return (
                                <div key={st.key} className="flex flex-col items-center gap-1.5">
                                  <div
                                    className={`w-full h-2 rounded-full transition-all ${
                                      isDone
                                        ? 'bg-primary'
                                        : isCurrent
                                          ? 'bg-gradient-to-r from-primary to-[#F2DC9B] shadow-[0_0_10px_rgba(212,180,106,0.6)]'
                                          : 'bg-[#22293A]'
                                    }`}
                                  />
                                  <span
                                    className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-center ${
                                      isCurrent
                                        ? 'text-[#F2DC9B]'
                                        : isDone
                                          ? 'text-primary'
                                          : 'text-chrome-light/50'
                                    }`}
                                  >
                                    {st.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                          {/* Live En Route ETA Banner */}
                          {status === 'en_route' && (
                            <div className="mt-2 p-3 rounded-lg bg-[#1E1A11] border border-primary/60 flex items-center gap-2.5 text-xs sm:text-sm text-[#F2DC9B]">
                              <Car className="w-4 h-4 shrink-0" />
                              <div>
                                <strong className="uppercase tracking-wider text-[11px] block">
                                  Georgina is En Route
                                </strong>
                                <span className="text-white font-medium">
                                  {booking.etaNote || 'Heading to your location now!'}
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Arrived Banner */}
                          {status === 'arrived' && (
                            <div className="mt-2 p-3 rounded-lg bg-[#172554]/60 border border-[#3B82F6]/60 flex items-center gap-2.5 text-xs sm:text-sm text-[#DBEAFE]">
                              <MapPin className="w-4 h-4 shrink-0 text-[#93C5FD]" />
                              <span>
                                <strong>Georgina has arrived on location!</strong> Please have your
                                valid government-issued photo ID and unsigned documents ready.
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* 2. INTERACTIVE APPROVE / DECLINE UPDATED TRAVEL QUOTE CARD */}
                      {needsQuoteApproval && (
                        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#1C170D] via-[#121722] to-[#0F131B] border-2 border-[#D4B46A] text-on-secondary space-y-4 shadow-xl">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#F2DC9B]">
                                <Sparkles className="w-3.5 h-3.5" /> Action Required · Updated Quote
                              </span>
                              <h4 className="font-slab text-lg font-bold text-white mt-0.5">
                                Please Approve Your Updated Travel &amp; Notarial Quote
                              </h4>
                            </div>
                            <span className="font-mono text-xl font-bold text-[#F2DC9B]">
                              ${(booking.pendingQuote?.total ?? booking.estimatedTotal).toFixed(2)}
                            </span>
                          </div>

                          {booking.pendingQuote?.note && (
                            <p className="text-xs sm:text-sm text-[#F3EFE4] bg-[#0B0E14]/80 border-l-3 border-[#D4B46A] px-3.5 py-2.5 rounded-lg">
                              <strong className="text-[#F2DC9B]">Note from Georgina:</strong>{' '}
                              {booking.pendingQuote.note}
                            </p>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs bg-[#0B0E14]/70 p-3.5 rounded-xl border border-primary/25">
                            <div>
                              <span className="text-chrome-light text-[10px] uppercase block">
                                Statutory Notarial Fee
                              </span>
                              <span className="font-mono font-bold text-white">
                                ${(booking.pendingQuote?.notaryFee ?? booking.estimatedNotaryFee).toFixed(2)}
                              </span>
                            </div>
                            <div>
                              <span className="text-chrome-light text-[10px] uppercase block">
                                Agreed Mobile Travel Fee
                              </span>
                              <span className="font-mono font-bold text-white">
                                ${(booking.pendingQuote?.travelFee ?? booking.estimatedTravelFee).toFixed(2)}
                              </span>
                            </div>
                            <div>
                              <span className="text-chrome-light text-[10px] uppercase block">
                                Proposed Date &amp; Slot
                              </span>
                              <span className="font-mono font-bold text-[#F2DC9B]">
                                {booking.pendingQuote?.date || booking.date} ·{' '}
                                {booking.pendingQuote?.timeSlot || booking.timeSlot}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setBusyBookingId(booking.id);
                                try {
                                  await onApproveQuote(booking);
                                } finally {
                                  setBusyBookingId(null);
                                }
                              }}
                              className="btn-enamel-red flex-1 py-3 px-5 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 min-h-[46px] cursor-pointer disabled:opacity-60"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>
                                {isBusy ? 'Confirming...' : 'Approve Quote & Lock My Slot'}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setBusyBookingId(booking.id);
                                try {
                                  await onDeclineQuote(booking);
                                } finally {
                                  setBusyBookingId(null);
                                }
                              }}
                              className="btn-enamel-navy py-3 px-5 rounded-xl text-xs font-bold uppercase tracking-wider text-chrome-light hover:text-white inline-flex items-center justify-center gap-2 min-h-[46px] cursor-pointer disabled:opacity-60"
                            >
                              <AlertCircle className="w-4 h-4" />
                              <span>Decline / Request Adjustment</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Appointment Window & Address */}
                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="bg-surface-muted/80 rounded-xl p-3.5 border border-border/60">
                          <dt className="text-text-secondary font-semibold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                            Appointment Window
                          </dt>
                          <dd className="font-bold text-secondary mt-1">
                            {booking.date} ·{' '}
                            <span className="font-mono text-primary">{booking.timeSlot}</span>
                          </dd>
                        </div>

                        <div className="bg-surface-muted/80 rounded-xl p-3.5 border border-border/60">
                          <dt className="text-text-secondary font-semibold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                            Signing Location
                          </dt>
                          <dd className="font-semibold text-secondary mt-1 break-words">
                            {booking.customAddress}
                          </dd>
                        </div>
                      </dl>

                      {booking.additionalNotes && (
                        <div className="p-3 rounded-xl bg-surface-muted/60 border border-border/60 text-xs text-text-secondary">
                          <span className="font-bold text-secondary">Notes: </span>
                          {booking.additionalNotes}
                        </div>
                      )}

                      {/* Itemized Estimate Strip */}
                      <div className="card-navy-enamel rounded-xl p-4 text-on-secondary">
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div>
                            <p className="text-[10px] uppercase tracking-wider text-chrome-light">
                              FL Statutory Fee
                            </p>
                            <p className="font-mono font-bold text-sm text-on-secondary mt-0.5 tabular-nums">
                              ${booking.estimatedNotaryFee.toFixed(2)}
                            </p>
                          </div>
                          <div className="border-x border-primary/25">
                            <p className="text-[10px] uppercase tracking-wider text-chrome-light">
                              Mobile Travel Fee
                            </p>
                            <p className="font-mono font-bold text-sm text-on-secondary mt-0.5 tabular-nums">
                              ${booking.estimatedTravelFee.toFixed(2)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase tracking-wider text-primary-light font-semibold">
                              Total
                            </p>
                            <p className="font-mono font-bold text-base text-primary-light mt-0.5 tabular-nums">
                              ${booking.estimatedTotal.toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* 3. CHAT & CANCEL ACTION BAR */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenChatIds((prev) => ({
                              ...prev,
                              [booking.id]: !prev[booking.id],
                            }))
                          }
                          className="btn-enamel-navy px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-primary-light inline-flex items-center gap-2 cursor-pointer min-h-[42px]"
                        >
                          <MessageSquare className="w-4 h-4" />
                          <span>{isChatOpen ? 'Hide Live Chat' : 'Message Georgina'}</span>
                          {unreadClient > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#C62026] text-white text-[10px] font-mono font-bold">
                              {unreadClient} new
                            </span>
                          )}
                        </button>

                        {canCancel && (
                          <div>
                            {confirmCancelId === booking.id ? (
                              <div className="flex items-center gap-2 bg-error-surface border border-error-border px-3 py-1.5 rounded-xl">
                                <span className="text-xs font-bold text-error">
                                  Cancel this signing?
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelId(null)}
                                  className="px-2.5 py-1 rounded-lg bg-white text-secondary text-xs font-bold border border-border cursor-pointer"
                                >
                                  Keep
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={async () => {
                                    setBusyBookingId(booking.id);
                                    try {
                                      await onCancelBooking(booking);
                                      setConfirmCancelId(null);
                                    } finally {
                                      setBusyBookingId(null);
                                    }
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-error text-white text-xs font-bold cursor-pointer"
                                >
                                  Yes, Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(booking.id)}
                                className="px-3.5 py-2 rounded-xl text-xs font-bold text-text-secondary hover:text-error hover:bg-error-surface border border-transparent hover:border-error-border transition-colors cursor-pointer"
                              >
                                Cancel Request
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Real-Time 2-Way Chat Thread */}
                      {isChatOpen && (
                        <div className="pt-2">
                          <BookingChatPanel
                            booking={booking}
                            viewerRole="client"
                            senderName={booking.clientName}
                            onSendMessage={onSendChatMessage}
                            onMarkRead={onMarkChatRead}
                            compact
                          />
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SUB-TAB 2: SAVED SIGNING DETAILS */}
        {activeSubTab === 'saved' && (
          <div className="space-y-6">
            <div className="card-navy-enamel rounded-2xl p-6 text-on-secondary flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="max-w-2xl">
                <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary-light">
                  1-Click Repeat Booking Profiles
                </span>
                <h3 className="font-slab text-xl font-bold text-on-secondary mt-1">
                  Saved Signing Locations &amp; Signer Details
                </h3>
                <p className="text-xs sm:text-sm text-chrome-light mt-1 leading-relaxed">
                  Ideal for law offices, title teams, families coordinating hospital or care-home
                  visits, or repeat clients. Save your address and preferred notarial act locally on
                  this device for instant booking prefill.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="btn-enamel-red px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{showAddForm ? 'Close Form' : 'Add Signing Profile'}</span>
              </button>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleAddProfile}
                className="card-chrome-enamel-featured rounded-2xl p-6 sm:p-8 space-y-5"
              >
                <div className="border-b border-border/70 pb-3">
                  <h4 className="font-slab text-lg font-bold text-secondary">
                    New Saved Signing Profile
                  </h4>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Stored privately in your browser so you can prefill Book Online in one click.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                      Profile Label *
                    </label>
                    <input
                      type="text"
                      required
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder="e.g. Law Office, Mom's Care Room"
                      className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                      Venue Type
                    </label>
                    <select
                      value={locationType}
                      onChange={(e) => setLocationType(e.target.value)}
                      className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
                    >
                      {TRAVEL_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                      Preferred Notarial Act
                    </label>
                    <select
                      value={defaultServiceId}
                      onChange={(e) => setDefaultServiceId(e.target.value)}
                      className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
                    >
                      {NOTARY_SERVICES.map((srv) => (
                        <option key={srv.id} value={srv.id}>
                          {srv.name} (${srv.fee})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                      Street Address / Room # *
                    </label>
                    <input
                      type="text"
                      required
                      value={streetAddress}
                      onChange={(e) => setStreetAddress(e.target.value)}
                      placeholder="123 Main St, Suite 200 or Room 412"
                      className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Winter Haven / Orlando"
                      className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                      ZIP Code
                    </label>
                    <input
                      type="text"
                      maxLength={5}
                      value={zipCode}
                      onChange={(e) => setZipCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="33839"
                      className="input-vellum w-full px-3.5 py-2.5 text-sm font-mono min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                      Est. Distance Bracket
                    </label>
                    <select
                      value={distanceBracketId}
                      onChange={(e) => setDistanceBracketId(e.target.value)}
                      className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
                    >
                      {TRAVEL_BRACKETS.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.milesRange} — {b.id === 'over_40' ? '$60 + $1/mi' : `$${b.fee}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                      Contact Name
                    </label>
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Full Name"
                      className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                      Contact Email
                    </label>
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                      Contact Phone
                    </label>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="(407) 555-0199"
                      className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
                    />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1.5">
                      Special Arrival / Document Notes (Optional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Gate code, reception desk check-in, witness needs, etc."
                      className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border border-border bg-surface text-text-secondary hover:text-secondary cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-enamel-red px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Save Signing Profile</span>
                  </button>
                </div>
              </form>
            )}

            {savedProfiles.length === 0 ? (
              <div className="card-chrome-enamel rounded-2xl p-10 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-secondary border border-primary/50 text-primary-light flex items-center justify-center mx-auto">
                  <Sparkles className="w-6 h-6" aria-hidden="true" />
                </div>
                <h4 className="font-slab text-lg font-bold text-secondary">
                  No Saved Signing Profiles Yet
                </h4>
                <p className="text-sm text-text-secondary max-w-md mx-auto">
                  Save your home, office, or care-facility details once so future bookings take less
                  than 30 seconds.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedProfiles.map((profile) => {
                  const srv = NOTARY_SERVICES.find((s) => s.id === profile.defaultServiceId);
                  const brk = TRAVEL_BRACKETS.find((b) => b.id === profile.distanceBracketId);

                  return (
                    <article
                      key={profile.id}
                      className="card-chrome-enamel rounded-2xl p-6 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="p-2 rounded-lg bg-surface-muted border border-border">
                              {getVenueIcon(profile.locationType)}
                            </span>
                            <div>
                              <h4 className="font-slab text-base font-bold text-secondary">
                                {profile.label}
                              </h4>
                              <p className="text-xs text-primary font-semibold">
                                {srv?.name || 'Standard Notarization'}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteProfile(profile.id)}
                            aria-label={`Delete ${profile.label}`}
                            className="p-2 rounded-lg text-text-secondary hover:text-error hover:bg-error-surface transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="mt-4 space-y-1.5 text-xs text-text-secondary">
                          <p className="flex items-start gap-2">
                            <MapPin
                              className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>
                              {profile.streetAddress}, {profile.city}
                              {profile.zipCode ? `, FL ${profile.zipCode}` : ''}
                            </span>
                          </p>
                          {brk && (
                            <p className="flex items-center gap-2">
                              <FileText
                                className="w-3.5 h-3.5 text-primary shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                Est. Bracket:{' '}
                                <strong className="text-secondary">{brk.milesRange}</strong>
                              </span>
                            </p>
                          )}
                          {profile.contactName && (
                            <p className="text-secondary font-medium">
                              Contact: {profile.contactName}
                              {profile.contactPhone ? ` · ${profile.contactPhone}` : ''}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onBookWithProfile({
                            serviceId: profile.defaultServiceId,
                            locationType: profile.locationType,
                            streetAddress: profile.streetAddress,
                            city: profile.city,
                            zipCode: profile.zipCode,
                            distanceBracketId: profile.distanceBracketId,
                            clientName: profile.contactName,
                            clientEmail: profile.contactEmail,
                            clientPhone: profile.contactPhone,
                            additionalNotes: profile.notes,
                          })
                        }
                        className="btn-enamel-red w-full py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>Use for Booking</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
