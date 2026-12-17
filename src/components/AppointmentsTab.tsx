import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Bell,
  BookmarkCheck,
  Building,
  Calendar,
  CalendarCheck,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  DollarSign,
  ExternalLink,
  FileText,
  Gift,
  Home,
  Info,
  Landmark,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Send,
  Share2,
  Sparkles,
  Trash2,
  UserCheck,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  AcceptedPaymentsConfig,
  CanonicalBookingStatus,
  ClientUserProfile,
  ContactInquiry,
  DirectThread,
  NOTARY_SERVICES,
  PAYOUT_METHOD_LABELS,
  PAYMENT_METHOD_LABELS,
  PaymentMethodId,
  PayoutMethodId,
  PayoutRequest,
  ReferralProfile,
  ReferralRecord,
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
import { DirectChatPanel } from './DirectChatPanel';
import { ClientAuthGate } from './ClientAuthGate';
import {
  deriveDirectThreadId,
  doesThreadBelongToClient,
} from '../services/directMessagingService';
import {
  buildPaymentLaunchUrl,
  getEnabledPaymentMethods,
} from '../utils/paymentLinks';
import {
  getWebsitePushOptIn,
  getWebsitePushPermission,
  isWebsitePushSupported,
  requestWebsitePushPermission,
  setWebsitePushOptIn,
} from '../utils/pushNotifications';
import { roundCurrency } from '../services/referralService';

interface AppointmentsTabProps {
  activeSubTab: AccountSubTabIntent;
  onSelectSubTab: (sub: AccountSubTabIntent) => void;
  currentUser: ClientUserProfile | null;
  onAuthSuccess: (profile: ClientUserProfile) => void;
  onClientSignOut: () => Promise<void>;
  bookings: Booking[];
  inquiries: ContactInquiry[];
  recentBookingIds: string[];
  savedProfiles: SavedSigningProfile[];
  paymentsConfig: AcceptedPaymentsConfig;
  referralProfile?: ReferralProfile | null;
  referrals?: ReferralRecord[];
  payoutRequests?: PayoutRequest[];
  onSubmitPayoutRequest?: (params: {
    profile: ReferralProfile;
    amount: number;
    method: PayoutMethodId;
    destination: string;
  }) => Promise<void>;
  onSaveProfile: (profile: SavedSigningProfile) => void;
  onDeleteProfile: (id: string) => void;
  onBookWithProfile: (prefill: BookingPrefill) => void;
  onBookNow: () => void;
  highlightBookingId?: string | null;
  onSubmitPaymentProof: (
    booking: Booking,
    method: Exclude<PaymentMethodId, 'in_person'>,
    reference?: string
  ) => Promise<void>;
  onApproveQuote: (booking: Booking) => Promise<void>;
  onDeclineQuote: (booking: Booking) => Promise<void>;
  onCancelBooking: (booking: Booking) => Promise<void>;
  directThreads: DirectThread[];
  onSendDirectMessage: (
    thread: DirectThread,
    text: string,
    senderRole: 'owner' | 'client',
    senderName: string
  ) => Promise<void>;
  onMarkDirectThreadRead: (thread: DirectThread, viewerRole: 'owner' | 'client') => void;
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
  currentUser,
  onAuthSuccess,
  onClientSignOut,
  bookings,
  inquiries,
  recentBookingIds,
  savedProfiles,
  paymentsConfig,
  referralProfile = null,
  referrals = [],
  payoutRequests = [],
  onSubmitPayoutRequest,
  onSaveProfile,
  onDeleteProfile,
  onBookWithProfile,
  onBookNow,
  highlightBookingId,
  onSubmitPaymentProof,
  onApproveQuote,
  onDeclineQuote,
  onCancelBooking,
  directThreads,
  onSendDirectMessage,
  onMarkDirectThreadRead,
}: AppointmentsTabProps) {
  const [lookupQuery, setLookupQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Per-booking interactive state
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [selectedPayMethodByBooking, setSelectedPayMethodByBooking] = useState<
    Record<string, Exclude<PaymentMethodId, 'in_person'>>
  >({});
  const [payRefByBooking, setPayRefByBooking] = useState<Record<string, string>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [expandedPayCardIds, setExpandedPayCardIds] = useState<Record<string, boolean>>({});
  const [pushPerm, setPushPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getWebsitePushPermission()
  );
  const [pushOptIn, setPushOptIn] = useState<boolean>(() => getWebsitePushOptIn());

  // Refer & Earn payout form state
  const [payoutMethod, setPayoutMethod] = useState<PayoutMethodId>('zelle');
  const [payoutDestination, setPayoutDestination] = useState('');
  const [payoutBusy, setPayoutBusy] = useState(false);
  const [payoutNotice, setPayoutNotice] = useState<string | null>(null);

  const handleToggleWebsitePush = async () => {
    if (!isWebsitePushSupported()) return;
    if (pushPerm === 'default') {
      const res = await requestWebsitePushPermission();
      setPushPerm(res);
      setPushOptIn(res === 'granted');
      return;
    }
    if (pushPerm === 'granted') {
      const next = !pushOptIn;
      setWebsitePushOptIn(next);
      setPushOptIn(next);
    }
  };

  const enabledPayMethods = useMemo(
    () => getEnabledPaymentMethods(paymentsConfig),
    [paymentsConfig]
  );

  const handleCopyText = async (key: string, text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } catch {
      // Fallback ignored cleanly
    }
  };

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

  // Match live Firestore bookings for signed-in account, recent IDs, deep-link ID, OR lookup query
  const visibleBookings = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    if (q) {
      return bookings.filter((b) => {
        const idMatch = b.id.toLowerCase().includes(q);
        const emailMatch = b.clientEmail.toLowerCase().includes(q);
        const nameMatch = b.clientName.toLowerCase().includes(q);
        return idMatch || emailMatch || nameMatch;
      });
    }
    const authEmail = currentUser?.email?.toLowerCase().trim();
    return bookings.filter(
      (b) =>
        (currentUser && (b.userId === currentUser.uid || (authEmail && b.clientEmail.toLowerCase() === authEmail))) ||
        recentBookingIds.includes(b.id) ||
        (highlightBookingId && b.id === highlightBookingId)
    );
  }, [bookings, currentUser, recentBookingIds, lookupQuery, highlightBookingId]);

  // Match inquiries belonging to the signed-in client account
  const visibleInquiries = useMemo(() => {
    if (!currentUser) return [];
    const authEmail = currentUser.email.toLowerCase().trim();
    return inquiries.filter(
      (inq) =>
        inq.userId === currentUser.uid ||
        inq.email.toLowerCase().trim() === authEmail
    );
  }, [inquiries, currentUser]);

  // Persistent standalone 1-on-1 Direct Messaging thread for the signed-in customer
  const clientDirectThread = useMemo<DirectThread | null>(() => {
    if (!currentUser) return null;
    const matched = directThreads.find((t) => doesThreadBelongToClient(t, currentUser));
    if (matched) return matched;
    const nowIso = new Date().toISOString();
    return {
      id: deriveDirectThreadId({ email: currentUser.email, uid: currentUser.uid }),
      customerUid: currentUser.uid,
      customerName: currentUser.name || currentUser.email.split('@')[0] || 'Client',
      customerEmail: currentUser.email,
      ...(currentUser.phone ? { customerPhone: currentUser.phone } : {}),
      createdAt: nowIso,
      updatedAt: nowIso,
      unreadByOwnerCount: 0,
      unreadByClientCount: 0,
      messageCount: 0,
    };
  }, [currentUser, directThreads]);

  const clientUnreadMessages = clientDirectThread?.unreadByClientCount || 0;

  // Referral stats for signed-in client
  const effectiveReferralCode =
    referralProfile?.referralCode || currentUser?.referralCode || '';
  const liveTravelCreditBalance = roundCurrency(
    referralProfile?.travelCreditBalance ?? currentUser?.travelCreditBalance ?? 0
  );
  const myReferrals = useMemo(() => {
    if (!currentUser) return [];
    return referrals
      .filter((r) => r.referrerUid === currentUser.uid)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }, [referrals, currentUser]);
  const myPayoutRequests = useMemo(() => {
    if (!currentUser) return [];
    return payoutRequests
      .filter((p) => p.uid === currentUser.uid)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }, [payoutRequests, currentUser]);
  const pendingPayoutTotal = useMemo(
    () =>
      roundCurrency(
        myPayoutRequests
          .filter((p) => p.status === 'pending')
          .reduce((sum, p) => sum + p.amount, 0)
      ),
    [myPayoutRequests]
  );
  const redeemablePayoutBalance = roundCurrency(
    Math.max(0, liveTravelCreditBalance - pendingPayoutTotal)
  );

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
      aria-label="My Account"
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
              My Account
            </h2>
            <p className="text-chrome-light text-sm mt-2 max-w-2xl leading-relaxed">
              Manage your appointments, referral rewards, saved signing profiles, and direct
              messages with Georgina in one place.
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

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-6">
        {/* Client Account & Website Push Bar */}
        <div className="card-navy-enamel rounded-2xl p-5 text-on-secondary flex flex-col md:flex-row md:items-center justify-between gap-4 border border-primary/40">
          {currentUser ? (
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/50 text-primary-light flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary-light">
                  Signed In for Direct Communication
                </p>
                <p className="text-sm font-semibold text-white">
                  {currentUser.name}{' '}
                  <span className="text-xs text-chrome-light font-normal">
                    ({currentUser.email})
                  </span>
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/50 text-primary-light flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary-light">
                  Client Login Required for Live Messaging
                </p>
                <p className="text-xs text-chrome-light">
                  Sign in with the email &amp; password you set on the inquiry form to message
                  Georgina and view your inquiry threads. All updates arrive via email &amp; website push alerts.
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isWebsitePushSupported() && pushPerm !== 'denied' && (
              <button
                type="button"
                onClick={handleToggleWebsitePush}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border cursor-pointer ${
                  pushPerm === 'granted' && pushOptIn
                    ? 'bg-success-surface text-success border-success-border'
                    : 'bg-[#1A2131] text-primary-light border-primary/45 hover:border-primary'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                <span>
                  {pushPerm === 'granted'
                    ? pushOptIn
                      ? 'Website Push: ON'
                      : 'Website Push: Paused'
                    : 'Enable Website Push Alerts'}
                </span>
              </button>
            )}
            {currentUser && (
              <button
                type="button"
                onClick={onClientSignOut}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#1A2131] hover:bg-[#232D42] text-chrome-light border border-primary/35 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>

        {/* Sub-tab Switcher */}
        <div className="flex flex-wrap items-center gap-3">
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
            <span>My Appointments &amp; Inquiries</span>
            {visibleBookings.length + visibleInquiries.length > 0 && (
              <span className="ml-1 px-2 py-0.5 rounded-full text-[11px] font-mono bg-primary text-on-primary font-extrabold">
                {visibleBookings.length + visibleInquiries.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectSubTab('messages')}
            className={`px-5 py-3 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'messages'
                ? 'btn-enamel-navy text-primary-light'
                : 'card-chrome-enamel text-text-primary hover:border-primary'
            }`}
          >
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
            <span>Messages</span>
            {clientUnreadMessages > 0 && (
              <span className="ml-1 px-2 py-0.5 rounded-full text-[11px] font-mono bg-[#C62026] text-white font-extrabold">
                {clientUnreadMessages}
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

          <button
            type="button"
            onClick={() => onSelectSubTab('referrals')}
            className={`px-5 py-3 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'referrals'
                ? 'btn-enamel-navy text-primary-light'
                : 'card-chrome-enamel text-text-primary hover:border-primary'
            }`}
          >
            <Gift className="w-4 h-4" aria-hidden="true" />
            <span>Refer &amp; Earn</span>
            {liveTravelCreditBalance > 0 && (
              <span className="ml-1 px-2 py-0.5 rounded-full text-[11px] font-mono bg-primary text-on-primary font-extrabold">
                ${liveTravelCreditBalance.toFixed(0)}
              </span>
            )}
          </button>
        </div>

        {/* SUB-TAB: DEDICATED PERSISTENT 1-ON-1 MESSAGES */}
        {activeSubTab === 'messages' && (
          <div className="space-y-5">
            {!currentUser || !clientDirectThread ? (
              <ClientAuthGate
                title="Sign In to Message Georgina"
                subtitle="Sign in with your email & password (or create a free account) to access your permanent 1-on-1 message history with Georgina."
                onAuthSuccess={onAuthSuccess}
              />
            ) : (
              <>
                <div className="card-chrome-enamel rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
                      Direct Customer &harr; Notary Thread
                    </span>
                    <h3 className="font-slab text-xl font-bold text-secondary mt-0.5">
                      Messages with Georgina Aubain
                    </h3>
                    <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
                      Your full chronological conversation stays saved here permanently — across all quotes, inquiries, and completed signings.
                    </p>
                  </div>
                  <a
                    href={siteConfig.brand.phoneHref}
                    className="btn-enamel-navy px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-primary-light inline-flex items-center gap-2 shrink-0"
                  >
                    <Phone className="w-4 h-4" aria-hidden="true" />
                    <span>{siteConfig.brand.phoneDisplay}</span>
                  </a>
                </div>

                <DirectChatPanel
                  thread={clientDirectThread}
                  viewerRole="client"
                  senderName={currentUser.name || currentUser.email}
                  onSendMessage={onSendDirectMessage}
                  onMarkRead={onMarkDirectThreadRead}
                  heightClassName="h-[440px] sm:h-[520px]"
                />
              </>
            )}
          </div>
        )}

        {/* SUB-TAB 1: MY APPOINTMENTS & INQUIRIES */}
        {activeSubTab === 'appointments' && (
          <div className="space-y-6">
            {!currentUser && (
              <ClientAuthGate
                title="Sign In to View Inquiries & Message Georgina"
                subtitle="Use the email and password you set up in the inquiry or booking form (or create an account now) to unlock 2-way portal messaging and website push notifications."
                onAuthSuccess={onAuthSuccess}
              />
            )}

            {/* Lookup Bar */}
            <div className="card-chrome-enamel rounded-2xl p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-slab text-lg font-bold text-secondary">
                    Look Up Your Appointment
                  </h3>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Enter your booking reference (e.g.{' '}
                    <span className="font-mono font-semibold">BK-123456</span>), name, or email
                    address to see live status or approve quotes.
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
                    placeholder="Booking #, name, or email..."
                    className="input-vellum w-full pl-10 pr-4 py-2.5 text-sm min-h-[44px]"
                  />
                </div>
              </div>
            </div>

            {currentUser && visibleInquiries.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-slab text-lg font-bold text-secondary">
                  Your Active Inquiries ({visibleInquiries.length})
                </h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {visibleInquiries.map((inq) => {
                    return (
                      <article
                        key={inq.id}
                        className="card-chrome-enamel rounded-2xl p-5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-border/60">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs font-bold text-primary">
                                {inq.id}
                              </span>
                              {inq.inquiryType === 'loan_signing_quote' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-primary-light border border-primary/45 text-[10px] font-bold uppercase tracking-wider">
                                  <Award className="w-3 h-3" /> Loan Signing Quote (NNA)
                                </span>
                              )}
                            </div>
                            <h4 className="font-slab text-base font-bold text-secondary mt-0.5">
                              {inq.name}
                            </h4>
                            <p className="text-[11px] text-text-secondary">
                              Sent {new Date(inq.createdAt).toLocaleString()}
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-warning-surface text-warning border border-warning-border">
                            Pending Review
                          </span>
                        </div>

                        {inq.inquiryType === 'loan_signing_quote' && inq.loanSigningDetails ? (
                          <div className="text-xs bg-surface-muted/80 p-3.5 rounded-xl border border-border/60 space-y-1.5">
                            <p>
                              <strong>Company:</strong> {inq.loanSigningDetails.companyName} ·{' '}
                              <strong>Type:</strong> {inq.loanSigningDetails.signingType}
                            </p>
                            <p>
                              <strong>Location:</strong> {inq.loanSigningDetails.cityZip || 'Central Florida'} ·{' '}
                              <strong>Target:</strong> {inq.loanSigningDetails.targetDate || 'Flexible'}{' '}
                              {inq.loanSigningDetails.targetTime}
                            </p>
                            <p>
                              <strong>Requirements:</strong>{' '}
                              {[
                                inq.loanSigningDetails.eDocsPrintingNeeded ? 'E-Docs Printing' : null,
                                inq.loanSigningDetails.scanBacksRequired ? 'Scan-Backs' : null,
                                inq.loanSigningDetails.courierDrop ? 'FedEx/UPS Drop' : null,
                              ]
                                .filter(Boolean)
                                .join(', ') || 'Standard'}
                            </p>
                            {inq.loanSigningDetails.additionalNotes && (
                              <p className="text-text-secondary">
                                <strong>Notes:</strong> {inq.loanSigningDetails.additionalNotes}
                              </p>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-secondary bg-surface-muted/80 p-3 rounded-xl border border-border/60 whitespace-pre-line">
                            {inq.message}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {visibleBookings.length === 0 ? (
              <div className="card-chrome-enamel rounded-2xl p-10 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-secondary border border-primary/50 text-primary-light flex items-center justify-center mx-auto">
                  <CalendarCheck className="w-7 h-7" aria-hidden="true" />
                </div>
                <h3 className="font-slab text-xl font-bold text-secondary">
                  {lookupQuery.trim()
                    ? 'No Matching Appointments Found'
                    : 'No Appointments Linked Yet'}
                </h3>
                <p className="text-sm text-text-secondary max-w-md mx-auto leading-relaxed">
                  {lookupQuery.trim()
                    ? `We couldn't find a booking matching "${lookupQuery}". Double-check your booking reference or email notareezsigning@gmail.com.`
                    : 'Appointments you book while signed in automatically appear here with live status updates, email & website push alerts, and 2-way messaging.'}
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
                            {booking.paymentStatus === 'paid' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950/90 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold uppercase">
                                <CheckCircle2 className="w-3 h-3" /> Paid
                                {booking.paymentMethod
                                  ? ` · ${PAYMENT_METHOD_LABELS[booking.paymentMethod]}`
                                  : ''}
                              </span>
                            )}
                            {booking.paymentStatus === 'submitted_verification' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning-surface text-warning border border-warning-border text-[10px] font-bold uppercase">
                                Payment Verifying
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

                      {/* 2. PAY TO FINALIZE QUOTE / PAYMENT VERIFICATION PANEL */}
                      {(needsQuoteApproval ||
                        booking.paymentStatus === 'submitted_verification' ||
                        (status !== 'completed' &&
                          status !== 'cancelled' &&
                          booking.paymentStatus !== 'paid' &&
                          expandedPayCardIds[booking.id])) && (
                        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#1C170D] via-[#121722] to-[#0F131B] border-2 border-[#D4B46A] text-on-secondary space-y-4 shadow-xl">
                          {booking.paymentStatus === 'submitted_verification' ? (
                            <div className="space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#F2DC9B]">
                                  <CheckCircle2 className="w-4 h-4" /> Payment Submission Received
                                </span>
                                <span className="font-mono text-lg font-bold text-[#F2DC9B]">
                                  ${(booking.pendingQuote?.total ?? booking.estimatedTotal).toFixed(2)}
                                </span>
                              </div>
                              <p className="text-xs sm:text-sm text-[#E6E9F0] leading-relaxed">
                                Thank you! We received your notice for{' '}
                                <strong className="text-white">
                                  {booking.paymentMethod
                                    ? PAYMENT_METHOD_LABELS[booking.paymentMethod]
                                    : 'Mobile Payment'}
                                </strong>
                                {booking.paymentReference
                                  ? ` (Ref: ${booking.paymentReference})`
                                  : ''}
                                . As soon as Georgina verifies the transfer, your{' '}
                                <strong className="text-[#F2DC9B]">
                                  {booking.date} at {booking.timeSlot}
                                </strong>{' '}
                                slot is officially locked and confirmed.
                              </p>
                            </div>
                          ) : (
                            <>
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#F2DC9B]">
                                    <Wallet className="w-3.5 h-3.5" />{' '}
                                    {paymentsConfig.requirePaymentToFinalizeQuote
                                      ? 'Action Required · Pay to Finalize Quote'
                                      : 'Quote Approval & Online Payment'}
                                  </span>
                                  <h4 className="font-slab text-lg font-bold text-white mt-0.5">
                                    {paymentsConfig.requirePaymentToFinalizeQuote
                                      ? 'Complete Payment to Finalize Quote & Lock Your Slot'
                                      : 'Review Quote & Pay Online'}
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

                              {/* Payment Method Picker: Cash App, Zelle, Venmo, PayPal, Chime Pay Anyone */}
                              {enabledPayMethods.length > 0 && (() => {
                                const activeMethodId =
                                  selectedPayMethodByBooking[booking.id] || enabledPayMethods[0].id;
                                const activeMethod =
                                  enabledPayMethods.find((m) => m.id === activeMethodId) ||
                                  enabledPayMethods[0];
                                const totalDue =
                                  booking.pendingQuote?.total ?? booking.estimatedTotal;
                                const launchUrl = buildPaymentLaunchUrl(
                                  activeMethod.id,
                                  activeMethod.entry,
                                  totalDue,
                                  booking.id
                                );
                                const handleCopyId = `${booking.id}-handle`;
                                const memoCopyId = `${booking.id}-memo`;
                                const memoValue = `NotarEez #${booking.id}`;

                                return (
                                  <div className="space-y-3 bg-[#0B0E14]/75 border border-primary/35 rounded-xl p-4">
                                    <div>
                                      <span className="text-[10px] font-bold uppercase tracking-wider text-primary-light block mb-2">
                                        1. Choose Your Payment App
                                      </span>
                                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                        {enabledPayMethods.map(({ id, entry }) => {
                                          const isSel = activeMethod.id === id;
                                          return (
                                            <button
                                              key={id}
                                              type="button"
                                              onClick={() =>
                                                setSelectedPayMethodByBooking((prev) => ({
                                                  ...prev,
                                                  [booking.id]: id,
                                                }))
                                              }
                                              className={`px-2.5 py-2 rounded-lg text-[11px] font-bold border transition-all cursor-pointer text-center ${
                                                isSel
                                                  ? 'bg-primary text-on-primary border-[#F2DC9B] shadow-md'
                                                  : 'bg-[#151B28] text-chrome-light border-primary/30 hover:border-primary'
                                              }`}
                                            >
                                              {entry.label}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>

                                    <div className="p-3.5 rounded-xl bg-[#131926] border border-primary/25 space-y-2.5 text-xs">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                          <span className="text-[10px] uppercase text-chrome-light block">
                                            Send ${totalDue.toFixed(2)} via {activeMethod.entry.label} to:
                                          </span>
                                          <span className="font-mono font-bold text-sm text-[#F2DC9B]">
                                            {activeMethod.entry.handle.trim() ||
                                              siteConfig.brand.phoneDisplay}
                                          </span>
                                          <span className="block text-[11px] text-chrome-light/80">
                                            Recipient: {paymentsConfig.recipientDisplayName}
                                          </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleCopyText(
                                                handleCopyId,
                                                activeMethod.entry.handle.trim() ||
                                                  siteConfig.brand.phoneDisplay
                                              )
                                            }
                                            className="px-3 py-1.5 rounded-lg bg-[#1E2538] hover:bg-[#27314A] text-primary-light border border-primary/40 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                          >
                                            {copiedKey === handleCopyId ? (
                                              <>
                                                <Check className="w-3.5 h-3.5" /> Copied
                                              </>
                                            ) : (
                                              <>
                                                <Copy className="w-3.5 h-3.5" /> Copy Handle
                                              </>
                                            )}
                                          </button>

                                          <button
                                            type="button"
                                            onClick={() => handleCopyText(memoCopyId, memoValue)}
                                            className="px-3 py-1.5 rounded-lg bg-[#1E2538] hover:bg-[#27314A] text-chrome-light border border-primary/30 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                          >
                                            {copiedKey === memoCopyId ? (
                                              <>
                                                <Check className="w-3.5 h-3.5" /> Copied #{booking.id}
                                              </>
                                            ) : (
                                              <>
                                                <Copy className="w-3.5 h-3.5" /> Copy Memo
                                              </>
                                            )}
                                          </button>

                                          {launchUrl && (
                                            <a
                                              href={launchUrl}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-[11px] font-bold inline-flex items-center gap-1"
                                            >
                                              <span>Open {activeMethod.entry.label}</span>
                                              <ExternalLink className="w-3 h-3" />
                                            </a>
                                          )}
                                        </div>
                                      </div>

                                      {activeMethod.entry.instructions && (
                                        <p className="text-[11px] text-chrome-light/90">
                                          {activeMethod.entry.instructions}
                                        </p>
                                      )}

                                      <div className="pt-1">
                                        <label className="block text-[10px] font-bold uppercase tracking-wider text-chrome-light mb-1">
                                          2. Your Sender Handle or Confirmation # (Optional)
                                        </label>
                                        <input
                                          type="text"
                                          value={payRefByBooking[booking.id] || ''}
                                          onChange={(e) =>
                                            setPayRefByBooking((prev) => ({
                                              ...prev,
                                              [booking.id]: e.target.value,
                                            }))
                                          }
                                          placeholder={`e.g. Your ${activeMethod.entry.label} name / last 4 / confirmation #`}
                                          maxLength={100}
                                          className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] text-white placeholder:text-chrome-light/50 text-xs border border-primary/35 focus:outline-none focus:border-primary"
                                        />
                                      </div>
                                    </div>

                                    <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={async () => {
                                          setBusyBookingId(booking.id);
                                          try {
                                            await onSubmitPaymentProof(
                                              booking,
                                              activeMethod.id,
                                              (payRefByBooking[booking.id] || '').trim() || undefined
                                            );
                                            setExpandedPayCardIds((prev) => ({
                                              ...prev,
                                              [booking.id]: false,
                                            }));
                                          } finally {
                                            setBusyBookingId(null);
                                          }
                                        }}
                                        className="btn-enamel-red flex-1 py-3 px-5 rounded-xl text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 min-h-[46px] cursor-pointer disabled:opacity-60"
                                      >
                                        <CheckCircle2 className="w-4 h-4" />
                                        <span>
                                          {isBusy
                                            ? 'Submitting...'
                                            : `I've Sent $${totalDue.toFixed(2)} via ${activeMethod.entry.label} — Finalize`}
                                        </span>
                                      </button>

                                      {needsQuoteApproval && (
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
                                          className="btn-enamel-navy py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider text-chrome-light hover:text-white inline-flex items-center justify-center gap-2 min-h-[46px] cursor-pointer disabled:opacity-60"
                                        >
                                          <AlertCircle className="w-4 h-4" />
                                          <span>Request Adjustment</span>
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })()}

                              {!paymentsConfig.requirePaymentToFinalizeQuote && needsQuoteApproval && (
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
                                  className="btn-enamel-navy w-full py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider text-primary-light cursor-pointer"
                                >
                                  Or Approve Quote Now &amp; Pay in Person
                                </button>
                              )}
                            </>
                          )}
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
                      <div className="card-navy-enamel rounded-xl p-4 text-on-secondary space-y-2">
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

                        {((booking.referralDiscountAmount ?? 0) > 0 ||
                          (booking.travelCreditApplied ?? 0) > 0) && (
                          <div className="pt-2 border-t border-primary/20 text-[11px] text-emerald-300 flex flex-wrap items-center justify-center gap-3">
                            {(booking.referralDiscountAmount ?? 0) > 0 && (
                              <span>
                                Referral Code ({booking.referralCodeUsed}): -$
                                {(booking.referralDiscountAmount ?? 0).toFixed(2)} Travel Fee
                              </span>
                            )}
                            {(booking.travelCreditApplied ?? 0) > 0 && (
                              <span>
                                Travel Credit Applied: -$
                                {(booking.travelCreditApplied ?? 0).toFixed(2)} Travel Fee
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* 3. PAY ONLINE & CANCEL ACTION BAR */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => onSelectSubTab('messages')}
                            className="btn-enamel-navy px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-primary-light inline-flex items-center gap-2 cursor-pointer min-h-[42px]"
                          >
                            <MessageSquare className="w-4 h-4" />
                            <span>Message Georgina</span>
                            {clientUnreadMessages > 0 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-[#C62026] text-white text-[10px] font-mono font-bold">
                                {clientUnreadMessages} new
                              </span>
                            )}
                          </button>

                          {!needsQuoteApproval &&
                            status !== 'completed' &&
                            status !== 'cancelled' &&
                            booking.paymentStatus !== 'paid' &&
                            booking.paymentStatus !== 'submitted_verification' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedPayCardIds((prev) => ({
                                    ...prev,
                                    [booking.id]: !prev[booking.id],
                                  }))
                                }
                                className="btn-enamel-red px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer min-h-[42px]"
                              >
                                <Wallet className="w-4 h-4" />
                                <span>
                                  {expandedPayCardIds[booking.id] ? 'Hide Payment' : 'Pay Online'}
                                </span>
                              </button>
                            )}
                        </div>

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

        {/* SUB-TAB 3: REFER & EARN ($10 OFF TRAVEL FEE / $10 TRAVEL CREDIT REWARDS) */}
        {activeSubTab === 'referrals' && (
          <div className="space-y-6">
            {!currentUser ? (
              <ClientAuthGate
                title="Sign In to Unlock Your Unique Referral Code"
                subtitle="Every registered NotarEez client gets a unique referral code to share with friends & colleagues for $10 off travel fees and $10 earned travel credits."
                onAuthSuccess={onAuthSuccess}
              />
            ) : (
              <>
                {/* Top Hero Card: Referral Code + Travel Credit Balance */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 card-navy-enamel rounded-2xl p-6 sm:p-8 text-on-secondary space-y-5 border border-primary/50">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-primary-light">
                          <Gift className="w-4 h-4" /> Get $10, Give $10 Referral Program
                        </span>
                        <h3 className="font-slab text-2xl sm:text-3xl font-bold text-white mt-1">
                          Get $10, Give $10
                        </h3>
                        <p className="text-xs sm:text-sm text-chrome-light mt-1.5 leading-relaxed">
                          You get <strong className="text-primary-light">$10.00 in Travel Credit</strong>{' '}
                          once a referred signing completes, and you give friends{' '}
                          <strong className="text-primary-light">$10.00 off</strong> their
                          first-time Mobile Travel Fee.
                        </p>
                      </div>
                    </div>

                    {/* Prominent Unique Code Box */}
                    <div className="p-4 sm:p-5 rounded-xl bg-[#0B0E14] border-2 border-primary/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] uppercase tracking-[0.2em] text-chrome-light block">
                          Your Unique Referral Code
                        </span>
                        <span className="font-mono text-2xl sm:text-3xl font-black tracking-[0.14em] text-primary-light">
                          {effectiveReferralCode || 'GENERATING...'}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={!effectiveReferralCode}
                        onClick={() => handleCopyText('referral-code-copy', effectiveReferralCode)}
                        className="btn-enamel-red px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
                      >
                        {copiedKey === 'referral-code-copy' ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Code Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" />
                            <span>Copy Code</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Pre-filled 1-Click Share Actions */}
                    {effectiveReferralCode && (() => {
                      const siteUrl =
                        typeof window !== 'undefined' ? window.location.origin : 'https://notareez.com';
                      const shareMessage = `Need a mobile notary? Use my code ${effectiveReferralCode} when booking with NotarEez Signing Services to get $10 off your travel fee! Book here: ${siteUrl}`;
                      const smsHref = `sms:?&body=${encodeURIComponent(shareMessage)}`;
                      const mailHref = `mailto:?subject=${encodeURIComponent(
                        'Get $10, Give $10 — $10 Off Your Mobile Notary Travel Fee (NotarEez)'
                      )}&body=${encodeURIComponent(shareMessage)}`;

                      return (
                        <div className="space-y-2.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-chrome-light block">
                            One-Click Share Options
                          </span>
                          <div className="flex flex-wrap gap-3">
                            <a
                              href={smsHref}
                              className="btn-enamel-navy px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-primary-light inline-flex items-center gap-2 border border-primary/45"
                            >
                              <Share2 className="w-4 h-4" />
                              <span>Share via Text (SMS)</span>
                            </a>
                            <a
                              href={mailHref}
                              className="btn-enamel-navy px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-primary-light inline-flex items-center gap-2 border border-primary/45"
                            >
                              <Mail className="w-4 h-4" />
                              <span>Share via Email</span>
                            </a>
                          </div>
                        </div>
                      );
                    })()}

                    <p className="text-[11px] text-chrome-light/80 leading-relaxed pt-1 border-t border-primary/20">
                      Florida Statute Ch. 117 Compliance: All referral discounts and earned credits apply
                      strictly toward itemized Mobile Travel / Convenience Fees and never discount
                      statutory Notarial Act fees.
                    </p>
                  </div>

                  {/* Right Column: Live Travel Credit Balance & Payout Progress */}
                  <div className="lg:col-span-5 card-chrome-enamel-featured rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-5">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                          Available Travel Credit Balance
                        </span>
                        <DollarSign className="w-5 h-5 text-primary" />
                      </div>
                      <p className="font-mono text-4xl sm:text-5xl font-black text-secondary tabular-nums">
                        ${liveTravelCreditBalance.toFixed(2)}
                      </p>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        Apply any amount toward future Mobile Travel Fees at booking checkout, or
                        request a cash/gift card payout once your balance reaches{' '}
                        <strong className="text-secondary">$30.00</strong>.
                      </p>

                      {/* Progress to $30 payout unlock */}
                      <div className="pt-2 space-y-1.5">
                        <div className="flex justify-between text-[11px] font-bold">
                          <span className="text-text-secondary uppercase tracking-wider">
                            Payout Unlock Progress
                          </span>
                          <span className="font-mono text-primary">
                            ${Math.min(30, liveTravelCreditBalance).toFixed(2)} / $30.00
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-surface-muted overflow-hidden border border-border-theme">
                          <div
                            className="h-full bg-gradient-to-r from-[#B58B2E] to-[#E6C574] transition-all"
                            style={{
                              width: `${Math.min(100, (liveTravelCreditBalance / 30) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={onBookNow}
                      className="btn-enamel-navy w-full py-3 rounded-xl text-xs font-bold uppercase tracking-wider text-primary-light inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Use Credit on a New Booking</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Request Payout Section (Unlocked ONLY when balance >= $30) */}
                <div className="card-chrome-enamel rounded-2xl p-6 sm:p-8 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
                    <div>
                      <h3 className="font-slab text-xl font-bold text-secondary">
                        Request Referral Payout ($30.00 Minimum)
                      </h3>
                      <p className="text-xs text-text-secondary mt-0.5">
                        {liveTravelCreditBalance >= 30
                          ? `You have $${redeemablePayoutBalance.toFixed(2)} ready to withdraw via Digital Gift Card, Zelle, or CashApp.`
                          : `Earn $${Math.max(0, 30 - liveTravelCreditBalance).toFixed(2)} more in referral credits to unlock cash or digital gift card payouts.`}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                        liveTravelCreditBalance >= 30
                          ? 'bg-success-surface text-success border-success-border'
                          : 'bg-surface-muted text-text-secondary border-border'
                      }`}
                    >
                      {liveTravelCreditBalance >= 30 ? 'Payouts Unlocked' : 'Locked (< $30.00)'}
                    </span>
                  </div>

                  {liveTravelCreditBalance >= 30 && referralProfile && onSubmitPayoutRequest && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setPayoutNotice(null);
                        if (redeemablePayoutBalance < 30) {
                          setPayoutNotice(
                            'Your pending payout request already covers your available $30+ balance.'
                          );
                          return;
                        }
                        if (!payoutDestination.trim()) {
                          setPayoutNotice('Please enter your Zelle, CashApp, or Gift Card email/handle.');
                          return;
                        }
                        setPayoutBusy(true);
                        try {
                          await onSubmitPayoutRequest({
                            profile: referralProfile,
                            amount: redeemablePayoutBalance,
                            method: payoutMethod,
                            destination: payoutDestination.trim(),
                          });
                          setPayoutDestination('');
                          setPayoutNotice(
                            `Payout request for $${redeemablePayoutBalance.toFixed(
                              2
                            )} via ${PAYOUT_METHOD_LABELS[payoutMethod]} submitted to Georgina!`
                          );
                        } finally {
                          setPayoutBusy(false);
                        }
                      }}
                      className="grid sm:grid-cols-12 gap-4 items-end"
                    >
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-secondary mb-1">
                          Payout Method
                        </label>
                        <select
                          value={payoutMethod}
                          onChange={(e) => setPayoutMethod(e.target.value as PayoutMethodId)}
                          className="input-vellum w-full px-3.5 py-2.5 text-sm font-semibold min-h-[44px]"
                        >
                          <option value="zelle">Zelle</option>
                          <option value="cashapp">CashApp</option>
                          <option value="gift_card">Digital Gift Card</option>
                        </select>
                      </div>

                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-secondary mb-1">
                          {payoutMethod === 'gift_card'
                            ? 'Delivery Email for Gift Card'
                            : payoutMethod === 'cashapp'
                            ? 'Your $Cashtag'
                            : 'Your Zelle Email or Phone'}
                        </label>
                        <input
                          type="text"
                          required
                          value={payoutDestination}
                          onChange={(e) => setPayoutDestination(e.target.value)}
                          placeholder={
                            payoutMethod === 'cashapp'
                              ? '$YourCashtag'
                              : payoutMethod === 'gift_card'
                              ? currentUser.email
                              : 'phone or email registered with Zelle'
                          }
                          className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <button
                          type="submit"
                          disabled={payoutBusy || redeemablePayoutBalance < 30}
                          className="btn-enamel-red w-full py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 min-h-[44px] cursor-pointer disabled:opacity-50"
                        >
                          <Send className="w-4 h-4" />
                          <span>
                            {payoutBusy
                              ? 'Sending...'
                              : `Request $${redeemablePayoutBalance.toFixed(2)}`}
                          </span>
                        </button>
                      </div>
                    </form>
                  )}

                  {payoutNotice && (
                    <p className="text-xs font-semibold text-success bg-success-surface border border-success-border p-3 rounded-xl">
                      {payoutNotice}
                    </p>
                  )}

                  {myPayoutRequests.length > 0 && (
                    <div className="space-y-2 pt-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                        Payout History
                      </h4>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {myPayoutRequests.map((req) => (
                          <div
                            key={req.id}
                            className="p-3.5 rounded-xl bg-surface-muted border border-border flex items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <span className="font-mono font-bold text-secondary">
                                ${req.amount.toFixed(2)} · {PAYOUT_METHOD_LABELS[req.method]}
                              </span>
                              <p className="text-[11px] text-text-secondary">
                                To: {req.destination} · {new Date(req.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                                req.status === 'paid'
                                  ? 'bg-success-surface text-success border border-success-border'
                                  : 'bg-warning-surface text-warning border border-warning-border'
                              }`}
                            >
                              {req.status === 'paid' ? 'Paid' : 'Pending'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* My Referrals Status List */}
                <div className="card-chrome-enamel rounded-2xl p-6 sm:p-8 space-y-4">
                  <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-3">
                    <div>
                      <h3 className="font-slab text-xl font-bold text-secondary">
                        My Referrals ({myReferrals.length})
                      </h3>
                      <p className="text-xs text-text-secondary mt-0.5">
                        Track friends who booked using your referral code. $10.00 credit is awarded
                        automatically once their signing is completed.
                      </p>
                    </div>
                  </div>

                  {myReferrals.length === 0 ? (
                    <div className="p-8 text-center text-sm text-text-secondary">
                      No referrals yet. Copy and share your code{' '}
                      <strong className="font-mono text-primary">{effectiveReferralCode}</strong>{' '}
                      above to start earning travel credits!
                    </div>
                  ) : (
                    <div className="divide-y divide-border/70">
                      {myReferrals.map((ref) => (
                        <div
                          key={ref.id}
                          className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm"
                        >
                          <div>
                            <p className="font-bold text-secondary">
                              {ref.referredFirstName}{' '}
                              <span className="text-xs font-normal text-text-secondary">
                                ({ref.referredMaskedEmail})
                              </span>
                            </p>
                            <p className="text-[11px] text-text-secondary">
                              Booked {new Date(ref.createdAt).toLocaleDateString()} · Code{' '}
                              <span className="font-mono">{ref.referrerCode}</span>
                            </p>
                          </div>

                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                              ref.status === 'completed'
                                ? 'bg-success-surface text-success border-success-border'
                                : ref.status === 'cancelled'
                                ? 'bg-error-surface text-error border-error-border'
                                : 'bg-warning-surface text-warning border-warning-border'
                            }`}
                          >
                            {ref.status === 'completed'
                              ? 'Completed (+$10 Earned)'
                              : ref.status === 'cancelled'
                              ? 'Cancelled'
                              : 'Pending'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
