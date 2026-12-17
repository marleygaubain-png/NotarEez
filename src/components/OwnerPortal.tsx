import React, { useMemo, useState } from 'react';
import {
  ALL_TIME_SLOTS,
  AcceptedPaymentsConfig,
  Booking,
  CanonicalBookingStatus,
  ContactInquiry,
  DAYS_OF_WEEK,
  DEFAULT_WEEKLY_SCHEDULE,
  DateSlotBlocks,
  DirectThread,
  NOTARY_SERVICES,
  PAYMENT_METHOD_LABELS,
  PAYOUT_METHOD_LABELS,
  PaymentMethodId,
  PayoutRequest,
  ReferralProfile,
  ReferralRecord,
  STATUS_META,
  ScheduleStatus,
  WeeklySchedule,
  isSlotLockedStatus,
  normalizeBookingStatus,
} from '../types';
import { DirectChatPanel } from './DirectChatPanel';
import { BrandLogo } from './BrandLogo';
import { deriveDirectThreadId } from '../services/directMessagingService';
import {
  AlertCircle,
  Award,
  Ban,
  Calendar,
  CalendarClock,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Cloud,
  CloudOff,
  CreditCard,
  DollarSign,
  Edit3,
  FileCheck,
  Gift,
  History,
  Inbox,
  Key,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Receipt,
  RefreshCw,
  Search,
  Send,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  UserCheck,
  Wallet,
  X,
  Zap,
} from 'lucide-react';

export interface QuoteModalSubmission {
  serviceId: string;
  quantity: number;
  notaryFee: number;
  travelFee: number;
  total: number;
  date: string;
  timeSlot: string;
  customAddress: string;
  note?: string;
}

interface OwnerPortalProps {
  bookings: Booking[];
  inquiries: ContactInquiry[];
  schedule: WeeklySchedule;
  dateSlotBlocks: DateSlotBlocks;
  paymentsConfig: AcceptedPaymentsConfig;
  onSavePaymentsConfig: (config: AcceptedPaymentsConfig) => Promise<void>;
  onVerifyPaymentAndLock: (booking: Booking, note?: string) => Promise<void>;
  onMarkBookingPaid: (
    booking: Booking,
    method: PaymentMethodId,
    reference?: string
  ) => Promise<void>;
  onTransitionStatus: (
    booking: Booking,
    nextStatus: CanonicalBookingStatus,
    options?: { etaNote?: string; note?: string; cancelReason?: string }
  ) => Promise<void>;
  onSendUpdatedQuote: (
    booking: Booking,
    quote: QuoteModalSubmission,
    mode: 'quote_sent' | 'accepted'
  ) => Promise<void>;
  onConvertInquiryToBooking: (
    inquiry: ContactInquiry,
    quote: QuoteModalSubmission,
    mode: 'quote_sent' | 'accepted'
  ) => Promise<void>;
  directThreads: DirectThread[];
  onSendDirectMessage: (
    thread: DirectThread,
    text: string,
    senderRole: 'owner' | 'client',
    senderName: string
  ) => Promise<void>;
  onMarkDirectThreadRead: (thread: DirectThread, viewerRole: 'owner' | 'client') => void;
  onResendReceiptEmail: (booking: Booking) => Promise<void>;
  onDeleteBooking: (bookingId: string) => void;
  onDeleteInquiry: (inquiryId: string) => void;
  onScheduleChange: (updated: WeeklySchedule) => void;
  onToggleDateSlotBlock: (date: string, slot: string) => void;
  onSignOut: () => void;
  currentUsername: string;
  currentPassword: string;
  onCredentialsChange: (newUsername: string, newPassword: string) => void;
  referralProfiles?: ReferralProfile[];
  referrals?: ReferralRecord[];
  payoutRequests?: PayoutRequest[];
  onMarkPayoutPaid?: (payout: PayoutRequest, ownerNote?: string) => Promise<void>;
  onAdjustReferralCredit?: (profile: ReferralProfile, deltaAmount: number) => Promise<void>;
  isSynced?: boolean;
  syncError?: string | null;
}

type OwnerTab = 'queue' | 'pending' | 'messages' | 'schedule' | 'completed' | 'referrals';

const ETA_PRESETS = ['15 mins away', '10 mins away', '5 mins away', 'Arriving shortly'];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysIso(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

function getSlotOrderIndex(slot: string): number {
  const idx = ALL_TIME_SLOTS.indexOf(slot);
  return idx >= 0 ? idx : 99;
}

function formatShortTimestamp(iso?: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function getStatusPillClasses(status: CanonicalBookingStatus): string {
  switch (status) {
    case 'pending_review':
      return 'bg-warning-surface text-warning border-warning-border';
    case 'quote_sent':
      return 'bg-[#1E1A11] text-[#F2DC9B] border-[#C9A243]';
    case 'accepted':
      return 'bg-success-surface text-success border-success-border';
    case 'en_route':
      return 'bg-info-surface text-info border-info-border';
    case 'arrived':
      return 'bg-[#172554] text-[#93C5FD] border-[#3B82F6]';
    case 'completed':
      return 'bg-[#064E3B] text-[#A7F3D0] border-[#10B981]';
    case 'cancelled':
      return 'bg-error-surface text-error border-error-border';
  }
}

export default function OwnerPortal({
  bookings,
  inquiries,
  schedule,
  dateSlotBlocks,
  paymentsConfig,
  onSavePaymentsConfig,
  onVerifyPaymentAndLock,
  onMarkBookingPaid,
  onTransitionStatus,
  onSendUpdatedQuote,
  onConvertInquiryToBooking,
  directThreads,
  onSendDirectMessage,
  onMarkDirectThreadRead,
  onResendReceiptEmail,
  onDeleteBooking,
  onDeleteInquiry,
  onScheduleChange,
  onToggleDateSlotBlock,
  onSignOut,
  currentUsername,
  currentPassword,
  onCredentialsChange,
  referralProfiles = [],
  referrals = [],
  payoutRequests = [],
  onMarkPayoutPaid,
  onAdjustReferralCredit,
  isSynced = true,
  syncError = null,
}: OwnerPortalProps) {
  const [activeTab, setActiveTab] = useState<OwnerTab>('queue');

  // Per-booking ETA draft & busy state
  const [etaDrafts, setEtaDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteInquiryId, setConfirmDeleteInquiryId] = useState<string | null>(null);

  // Selected persistent 1-on-1 conversation in Messages Inbox tab
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [threadSearch, setThreadSearch] = useState('');

  // Quote Editor / Inquiry Converter modal state
  const [quoteModalTarget, setQuoteModalTarget] = useState<
    | { kind: 'booking'; booking: Booking }
    | { kind: 'inquiry'; inquiry: ContactInquiry }
    | null
  >(null);
  const [qServiceId, setQServiceId] = useState(NOTARY_SERVICES[0].id);
  const [qQuantity, setQQuantity] = useState(1);
  const [qTravelFee, setQTravelFee] = useState('25');
  const [qDate, setQDate] = useState(getTodayIso());
  const [qTimeSlot, setQTimeSlot] = useState('10:00 AM');
  const [qAddress, setQAddress] = useState('');
  const [qNote, setQNote] = useState('');
  const [qSubmitting, setQSubmitting] = useState(false);

  // Schedule Tab: Daily Slot Inspector date
  const [selectedScheduleDate, setSelectedScheduleDate] = useState<string>(getTodayIso());

  // Completed & Audit Log filters + expanded audit rows
  const [auditFilter, setAuditFilter] = useState<'completed' | 'cancelled' | 'all'>('completed');
  const [expandedAuditIds, setExpandedAuditIds] = useState<Record<string, boolean>>({});

  // Security Settings Modal
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [secUsername, setSecUsername] = useState(currentUsername);
  const [secCurrentPass, setSecCurrentPass] = useState('');
  const [secNewPass, setSecNewPass] = useState('');
  const [secConfirmPass, setSecConfirmPass] = useState('');
  const [secFeedback, setSecFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Payment Methods Modal (Cash App, Zelle, Venmo, PayPal, Chime Pay Anyone)
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [payDraft, setPayDraft] = useState<AcceptedPaymentsConfig>(paymentsConfig);
  const [savingPayConfig, setSavingPayConfig] = useState(false);
  const [markPaidOpenId, setMarkPaidOpenId] = useState<string | null>(null);
  const [markPaidMethod, setMarkPaidMethod] = useState<PaymentMethodId>('cashapp');
  const [markPaidRef, setMarkPaidRef] = useState('');

  // Referrals & Payouts tab controls
  const [referralSearch, setReferralSearch] = useState('');
  const [payoutNotes, setPayoutNotes] = useState<Record<string, string>>({});
  const [payoutBusyId, setPayoutBusyId] = useState<string | null>(null);
  const [customCreditDrafts, setCustomCreditDrafts] = useState<Record<string, string>>({});
  const [creditBusyUid, setCreditBusyUid] = useState<string | null>(null);

  const todayIso = getTodayIso();

  // Partition bookings by lifecycle stage
  const queueBookings = useMemo(() => {
    return bookings
      .filter((b) => {
        const s = normalizeBookingStatus(b.status);
        return s === 'accepted' || s === 'en_route' || s === 'arrived';
      })
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return getSlotOrderIndex(a.timeSlot) - getSlotOrderIndex(b.timeSlot);
      });
  }, [bookings]);

  const pendingBookings = useMemo(() => {
    return bookings
      .filter((b) => {
        const s = normalizeBookingStatus(b.status);
        return s === 'pending_review' || s === 'quote_sent';
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [bookings]);

  const completedOrCancelledBookings = useMemo(() => {
    return bookings
      .filter((b) => {
        const s = normalizeBookingStatus(b.status);
        if (auditFilter === 'completed') return s === 'completed';
        if (auditFilter === 'cancelled') return s === 'cancelled';
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [bookings, auditFilter]);

  // Unified, persistent 1-on-1 Direct Messaging threads (persisted directThreads + customer directory from bookings/inquiries)
  const allOwnerThreads = useMemo(() => {
    const map = new Map<string, DirectThread>();
    for (const dt of directThreads) {
      map.set(dt.id, dt);
    }
    for (const b of bookings) {
      const tid = deriveDirectThreadId({ email: b.clientEmail, uid: b.userId });
      if (!map.has(tid)) {
        map.set(tid, {
          id: tid,
          customerUid: b.userId,
          customerName: b.clientName,
          customerEmail: b.clientEmail,
          customerPhone: b.clientPhone,
          createdAt: b.createdAt,
          updatedAt: b.createdAt,
          unreadByOwnerCount: 0,
          unreadByClientCount: 0,
          messageCount: 0,
        });
      }
    }
    for (const inq of inquiries) {
      const tid = deriveDirectThreadId({ email: inq.email, uid: inq.userId });
      if (!map.has(tid)) {
        map.set(tid, {
          id: tid,
          customerUid: inq.userId,
          customerName: inq.name,
          customerEmail: inq.email,
          customerPhone: inq.phone,
          createdAt: inq.createdAt,
          updatedAt: inq.createdAt,
          unreadByOwnerCount: 0,
          unreadByClientCount: 0,
          messageCount: 0,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      const aTs = new Date(a.lastMessageAt || a.updatedAt || a.createdAt || 0).getTime();
      const bTs = new Date(b.lastMessageAt || b.updatedAt || b.createdAt || 0).getTime();
      return bTs - aTs;
    });
  }, [directThreads, bookings, inquiries]);

  const totalUnreadMessages = useMemo(() => {
    return allOwnerThreads.reduce((sum, t) => sum + (t.unreadByOwnerCount || 0), 0);
  }, [allOwnerThreads]);

  const filteredOwnerThreads = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    if (!q) return allOwnerThreads;
    return allOwnerThreads.filter(
      (t) =>
        t.customerName.toLowerCase().includes(q) ||
        t.customerEmail.toLowerCase().includes(q) ||
        (t.customerPhone && t.customerPhone.toLowerCase().includes(q))
    );
  }, [allOwnerThreads, threadSearch]);

  const activeDirectThread = useMemo(() => {
    if (selectedThreadId) {
      const found = allOwnerThreads.find((t) => t.id === selectedThreadId);
      if (found) return found;
    }
    return filteredOwnerThreads[0] || allOwnerThreads[0] || null;
  }, [allOwnerThreads, filteredOwnerThreads, selectedThreadId]);

  const customerActivityStats = useMemo(() => {
    const counts = new Map<string, { bookingsCount: number; inquiriesCount: number; latestBooking?: Booking }>();
    for (const b of bookings) {
      const tid = deriveDirectThreadId({ email: b.clientEmail, uid: b.userId });
      const prev = counts.get(tid) || { bookingsCount: 0, inquiriesCount: 0 };
      const latest =
        !prev.latestBooking || new Date(b.createdAt).getTime() > new Date(prev.latestBooking.createdAt).getTime()
          ? b
          : prev.latestBooking;
      counts.set(tid, { ...prev, bookingsCount: prev.bookingsCount + 1, latestBooking: latest });
    }
    for (const inq of inquiries) {
      const tid = deriveDirectThreadId({ email: inq.email, uid: inq.userId });
      const prev = counts.get(tid) || { bookingsCount: 0, inquiriesCount: 0 };
      counts.set(tid, { ...prev, inquiriesCount: prev.inquiriesCount + 1 });
    }
    return counts;
  }, [bookings, inquiries]);

  const openCustomerDirectMessages = (params: { email: string; uid?: string }) => {
    const tid = deriveDirectThreadId({ email: params.email, uid: params.uid });
    setSelectedThreadId(tid);
    setActiveTab('messages');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const completedRevenue = useMemo(() => {
    return bookings
      .filter((b) => normalizeBookingStatus(b.status) === 'completed')
      .reduce((acc, b) => acc + (b.estimatedTotal || 0), 0);
  }, [bookings]);

  // Quote Modal helpers
  const openEditQuoteForBooking = (booking: Booking) => {
    setQuoteModalTarget({ kind: 'booking', booking });
    setQServiceId(booking.pendingQuote?.serviceId || booking.serviceId || NOTARY_SERVICES[0].id);
    setQQuantity(booking.pendingQuote?.quantity || booking.quantity || 1);
    setQTravelFee(
      String(booking.pendingQuote?.travelFee ?? booking.estimatedTravelFee ?? 25)
    );
    setQDate(booking.pendingQuote?.date || booking.date || todayIso);
    setQTimeSlot(booking.pendingQuote?.timeSlot || booking.timeSlot || '10:00 AM');
    setQAddress(booking.customAddress || '');
    setQNote(booking.pendingQuote?.note || '');
  };

  const pendingPayouts = useMemo(
    () =>
      payoutRequests
        .filter((p) => p.status === 'pending')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [payoutRequests]
  );

  const paidPayouts = useMemo(
    () =>
      payoutRequests
        .filter((p) => p.status === 'paid')
        .sort(
          (a, b) =>
            new Date(b.paidAt || b.createdAt).getTime() -
            new Date(a.paidAt || a.createdAt).getTime()
        ),
    [payoutRequests]
  );

  const filteredReferralProfiles = useMemo(() => {
    const q = referralSearch.trim().toLowerCase();
    const sorted = [...referralProfiles].sort(
      (a, b) => (b.travelCreditBalance || 0) - (a.travelCreditBalance || 0)
    );
    if (!q) return sorted;
    return sorted.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.referralCode.toLowerCase().includes(q) ||
        p.maskedEmail.toLowerCase().includes(q)
    );
  }, [referralProfiles, referralSearch]);

  const openConvertForInquiry = (inquiry: ContactInquiry) => {
    setQuoteModalTarget({ kind: 'inquiry', inquiry });
    const lsd = inquiry.loanSigningDetails;
    // Attempt light parse of slot/date if generated by Forced Inquiry or Loan Signing Quote
    const dateMatch = inquiry.message.match(/(\d{4}-\d{2}-\d{2})/);
    const slotMatch = inquiry.message.match(/at (\d{1,2}:\d{2}\s?[AP]M)/i);
    setQServiceId(NOTARY_SERVICES[0].id);
    setQQuantity(1);
    setQTravelFee('25');
    setQDate((lsd?.targetDate && /^\d{4}-\d{2}-\d{2}$/.test(lsd.targetDate) ? lsd.targetDate : dateMatch?.[1]) || todayIso);
    setQTimeSlot(slotMatch?.[1]?.toUpperCase() || '10:00 AM');
    setQAddress(lsd?.cityZip || '');
    setQNote(lsd ? `${lsd.signingType} — ${lsd.companyName}` : '');
  };

  const selectedQService =
    NOTARY_SERVICES.find((s) => s.id === qServiceId) || NOTARY_SERVICES[0];
  const computedQNotaryFee = selectedQService.fee * Math.max(1, qQuantity);
  const parsedQTravelFee = Math.max(0, Number(qTravelFee) || 0);
  const computedQTotal = computedQNotaryFee + parsedQTravelFee;

  const isSlotConflictingInModal = useMemo(() => {
    const excludeId =
      quoteModalTarget?.kind === 'booking' ? quoteModalTarget.booking.id : null;
    return bookings.find(
      (b) =>
        b.id !== excludeId &&
        b.date === qDate &&
        b.timeSlot === qTimeSlot &&
        isSlotLockedStatus(b.status)
    );
  }, [bookings, qDate, qTimeSlot, quoteModalTarget]);

  const handleQuoteModalSubmit = async (mode: 'quote_sent' | 'accepted') => {
    if (!quoteModalTarget || qSubmitting) return;
    setQSubmitting(true);
    try {
      const payload: QuoteModalSubmission = {
        serviceId: qServiceId,
        quantity: Math.max(1, qQuantity),
        notaryFee: computedQNotaryFee,
        travelFee: parsedQTravelFee,
        total: computedQTotal,
        date: qDate,
        timeSlot: qTimeSlot,
        customAddress: qAddress.trim() || 'Mobile Signing Address (Confirm with Client)',
        note: qNote.trim() || undefined,
      };
      if (quoteModalTarget.kind === 'booking') {
        await onSendUpdatedQuote(quoteModalTarget.booking, payload, mode);
      } else {
        await onConvertInquiryToBooking(quoteModalTarget.inquiry, payload, mode);
      }
      setQuoteModalTarget(null);
    } finally {
      setQSubmitting(false);
    }
  };

  const handleQuickTransition = async (
    booking: Booking,
    nextStatus: CanonicalBookingStatus,
    options?: { etaNote?: string; note?: string; cancelReason?: string }
  ) => {
    setBusyId(booking.id);
    try {
      await onTransitionStatus(booking, nextStatus, options);
      setConfirmCancelId(null);
    } finally {
      setBusyId(null);
    }
  };

  // Weekly schedule toggle
  const toggleScheduleSlot = (day: string, slot: string) => {
    const currentStatus = schedule[day]?.[slot] || 'home';
    const nextStatus: ScheduleStatus =
      currentStatus === 'home'
        ? 'away'
        : currentStatus === 'away'
          ? 'unavailable'
          : 'home';
    onScheduleChange({
      ...schedule,
      [day]: {
        ...(schedule[day] || {}),
        [slot]: nextStatus,
      },
    });
  };

  // Daily slot inspector helper
  const selectedDayOfWeek = useMemo(() => {
    const [y, m, d] = selectedScheduleDate.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('en-US', {
      weekday: 'long',
    });
  }, [selectedScheduleDate]);

  const handleSaveCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    setSecFeedback(null);
    if (secCurrentPass !== currentPassword) {
      setSecFeedback({ type: 'error', text: 'Current password is incorrect.' });
      return;
    }
    if (!secUsername.trim()) {
      setSecFeedback({ type: 'error', text: 'Username cannot be empty.' });
      return;
    }
    const finalPass = secNewPass.trim() ? secNewPass.trim() : currentPassword;
    if (secNewPass.trim() && secNewPass.trim() !== secConfirmPass.trim()) {
      setSecFeedback({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    onCredentialsChange(secUsername.trim(), finalPass);
    setSecCurrentPass('');
    setSecNewPass('');
    setSecConfirmPass('');
    setSecFeedback({ type: 'success', text: 'Owner credentials updated & synced.' });
  };

  const tabs: Array<{
    id: OwnerTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: number;
    badgeTone?: 'gold' | 'red';
  }> = [
    {
      id: 'queue',
      label: 'Update Queue',
      shortLabel: 'Queue',
      icon: <Zap className="w-4 h-4" />,
      badge: queueBookings.length,
      badgeTone: 'gold',
    },
    {
      id: 'pending',
      label: 'Pending & Quotes',
      shortLabel: 'Pending',
      icon: <Inbox className="w-4 h-4" />,
      badge: pendingBookings.length + inquiries.length,
      badgeTone: pendingBookings.length + inquiries.length > 0 ? 'red' : 'gold',
    },
    {
      id: 'messages',
      label: 'Messages',
      shortLabel: 'Chat',
      icon: <MessageSquare className="w-4 h-4" />,
      badge: totalUnreadMessages,
      badgeTone: totalUnreadMessages > 0 ? 'red' : 'gold',
    },
    {
      id: 'schedule',
      label: 'Schedule & Slots',
      shortLabel: 'Schedule',
      icon: <CalendarClock className="w-4 h-4" />,
    },
    {
      id: 'completed',
      label: 'Completed & Audit',
      shortLabel: 'Audit',
      icon: <Receipt className="w-4 h-4" />,
      badge: bookings.filter((b) => normalizeBookingStatus(b.status) === 'completed').length,
      badgeTone: 'gold',
    },
    {
      id: 'referrals',
      label: 'Referrals & Payouts',
      shortLabel: 'Referrals',
      icon: <Gift className="w-4 h-4" />,
      badge: pendingPayouts.length,
      badgeTone: pendingPayouts.length > 0 ? 'red' : 'gold',
    },
  ];

  return (
    <div className="min-h-screen bg-background text-text-primary flex flex-col">
      {/* Top 3D Obsidian & 24k Gold Command Header */}
      <header className="hero-bg text-on-secondary border-b border-primary/40 sticky top-0 z-30 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <BrandLogo variant="dark-surface" className="w-12 h-12 shrink-0" />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-slab heading-gold-foil text-lg sm:text-xl font-bold tracking-wide">
                    NotarEez Field Command Center
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                      isSynced
                        ? 'bg-success-surface/90 text-success border-success-border'
                        : 'bg-warning-surface text-warning border-warning-border'
                    }`}
                  >
                    {isSynced ? <Cloud className="w-3 h-3" /> : <CloudOff className="w-3 h-3" />}
                    {isSynced ? 'Live Sync' : 'Offline Cache'}
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-chrome-light">
                  Georgina Aubain &bull; Mobile Dispatch, Quotes, 2-Way Chat &amp; Resend Audit
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setPayDraft(paymentsConfig);
                  setShowPaymentModal(true);
                }}
                className="btn-enamel-red px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                title="Configure Cash App, Zelle, Venmo, PayPal, and Chime Pay Anyone"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Payment Setup</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSecUsername(currentUsername);
                  setSecFeedback(null);
                  setShowSecurityModal(true);
                }}
                className="btn-enamel-navy px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider text-primary-light inline-flex items-center gap-1.5 cursor-pointer"
                title="Owner Login Security Settings"
              >
                <Key className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Security</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="btn-enamel-navy px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider text-chrome-light hover:text-primary-light inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {syncError && (
            <div className="mt-3 px-3.5 py-2 rounded-lg bg-warning-surface text-warning border border-warning-border text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{syncError}</span>
            </div>
          )}

          {/* 5-Tab Command Bar */}
          <nav
            aria-label="Owner Command Center Tabs"
            className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
          >
            {tabs.map((t) => {
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`px-3.5 sm:px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-all shrink-0 cursor-pointer min-h-[42px] ${
                    isActive
                      ? 'btn-enamel-red text-on-primary shadow-md'
                      : 'bg-[#161C29] text-chrome-light hover:text-primary-light border border-primary/25 hover:border-primary/60'
                  }`}
                >
                  {t.icon}
                  <span className="hidden sm:inline">{t.label}</span>
                  <span className="sm:hidden">{t.shortLabel}</span>
                  {typeof t.badge === 'number' && t.badge > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-extrabold ${
                        isActive
                          ? 'bg-[#0F131B] text-[#F2DC9B]'
                          : t.badgeTone === 'red'
                            ? 'bg-[#C62026] text-white'
                            : 'bg-primary/20 text-primary-light'
                      }`}
                    >
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>
      <div className="chrome-divider" />

      {/* Quick KPI Strip */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="card-navy-enamel rounded-xl p-4 text-on-secondary">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-chrome-light">
              Active Queue
            </p>
            <p className="font-mono text-2xl font-bold text-primary-light mt-1">
              {queueBookings.length}
            </p>
            <p className="text-[11px] text-chrome-light/80 mt-0.5">Locked &amp; in-progress</p>
          </div>
          <div className="card-navy-enamel rounded-xl p-4 text-on-secondary">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-chrome-light">
              Pending Pipeline
            </p>
            <p className="font-mono text-2xl font-bold text-primary-light mt-1">
              {pendingBookings.length + inquiries.length}
            </p>
            <p className="text-[11px] text-chrome-light/80 mt-0.5">
              {pendingBookings.length} bookings · {inquiries.length} inquiries
            </p>
          </div>
          <div className="card-navy-enamel rounded-xl p-4 text-on-secondary">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-chrome-light">
              Unread Messages
            </p>
            <p className="font-mono text-2xl font-bold text-primary-light mt-1">
              {totalUnreadMessages}
            </p>
            <p className="text-[11px] text-chrome-light/80 mt-0.5">Real-time 2-way chat</p>
          </div>
          <div className="card-navy-enamel rounded-xl p-4 text-on-secondary">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-chrome-light">
              Completed Revenue
            </p>
            <p className="font-mono text-2xl font-bold text-primary-light mt-1">
              ${completedRevenue.toFixed(0)}
            </p>
            <p className="text-[11px] text-chrome-light/80 mt-0.5">FL receipts dispatched</p>
          </div>
        </div>
      </div>

      {/* Main Active Tab Body */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-16 flex-grow">
        {/* ================================================================
            TAB 1: UPDATE QUEUE (LIVE DISPATCH)
           ================================================================ */}
        {activeTab === 'queue' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-slab text-2xl font-bold text-secondary">
                  Live Dispatch Update Queue
                </h2>
                <p className="text-xs sm:text-sm text-text-secondary">
                  1-tap mobile status progression for confirmed signings. Each tap updates the
                  client portal in real time and dispatches a branded Resend email.
                </p>
              </div>
              {pendingBookings.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('pending')}
                  className="btn-enamel-navy px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-primary-light inline-flex items-center gap-2 cursor-pointer"
                >
                  <Inbox className="w-4 h-4" />
                  <span>{pendingBookings.length} Pending Review</span>
                </button>
              )}
            </div>

            {queueBookings.length === 0 ? (
              <div className="card-chrome-enamel rounded-2xl p-10 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-secondary border border-primary/50 text-primary-light flex items-center justify-center mx-auto">
                  <Car className="w-7 h-7" />
                </div>
                <h3 className="font-slab text-xl font-bold text-secondary">
                  No Active Signings in Queue
                </h3>
                <p className="text-sm text-text-secondary max-w-md mx-auto">
                  Once a client approves a quote or you tap <strong>Force Confirm &amp; Lock Slot</strong>{' '}
                  in Pending &amp; Quotes, the signing moves here for live in-car dispatch.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {queueBookings.map((booking) => {
                  const status = normalizeBookingStatus(booking.status);
                  const srv = NOTARY_SERVICES.find((s) => s.id === booking.serviceId);
                  const isToday = booking.date === todayIso;
                  const etaValue = etaDrafts[booking.id] ?? booking.etaNote ?? '';
                  const isBusy = busyId === booking.id;
                  const unread = booking.unreadByOwnerCount || 0;
                  const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    booking.customAddress || ''
                  )}`;

                  return (
                    <article
                      key={booking.id}
                      className={`${
                        isToday || status === 'en_route' || status === 'arrived'
                          ? 'card-chrome-enamel-featured'
                          : 'card-chrome-enamel'
                      } rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4`}
                    >
                      <div className="space-y-4">
                        {/* Header row */}
                        <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-border/70">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs font-bold text-primary">
                                #{booking.id}
                              </span>
                              {isToday && (
                                <span className="px-2 py-0.5 rounded-full bg-primary text-on-primary text-[10px] font-extrabold uppercase tracking-wider">
                                  Today
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-success">
                                <Lock className="w-3 h-3" /> Slot Locked
                              </span>
                              {booking.paymentStatus === 'paid' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950/90 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold uppercase">
                                  <CheckCircle2 className="w-3 h-3" /> Paid
                                  {booking.paymentMethod ? ` (${PAYMENT_METHOD_LABELS[booking.paymentMethod]})` : ''}
                                </span>
                              ) : booking.paymentStatus === 'submitted_verification' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning-surface text-warning border border-warning-border text-[10px] font-bold uppercase">
                                  Verify {booking.paymentMethod ? PAYMENT_METHOD_LABELS[booking.paymentMethod] : 'Payment'}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-muted text-text-secondary border border-border text-[10px] font-bold uppercase">
                                  Unpaid
                                </span>
                              )}
                            </div>
                            <h3 className="font-slab text-xl font-bold text-secondary mt-1">
                              {booking.clientName}
                            </h3>
                            <p className="text-xs text-text-secondary">
                              {srv?.name || 'Notarial Act'} &times; {booking.quantity} &bull;{' '}
                              <span className="font-mono font-bold text-secondary">
                                ${booking.estimatedTotal.toFixed(2)}
                              </span>{' '}
                              <span className="text-[11px]">
                                (${booking.estimatedNotaryFee} stat + ${booking.estimatedTravelFee} travel)
                              </span>
                            </p>
                          </div>
                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${getStatusPillClasses(
                              status
                            )}`}
                          >
                            {STATUS_META[status].shortLabel}
                          </span>
                        </div>

                        {/* Time & Address */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                          <div className="p-3 rounded-xl bg-surface-muted/90 border border-border/60">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-primary" /> Scheduled Window
                            </span>
                            <p className="font-bold text-secondary mt-1">
                              {booking.date} &bull;{' '}
                              <span className="font-mono text-primary">{booking.timeSlot}</span>
                            </p>
                          </div>
                          <div className="p-3 rounded-xl bg-surface-muted/90 border border-border/60">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-primary" /> Location
                            </span>
                            <p className="font-semibold text-secondary mt-1 break-words">
                              {booking.customAddress}
                            </p>
                          </div>
                        </div>

                        {booking.additionalNotes && (
                          <p className="text-xs text-text-secondary bg-surface-muted/60 rounded-lg px-3 py-2 border border-border/50">
                            <strong className="text-secondary">Notes:</strong>{' '}
                            {booking.additionalNotes}
                          </p>
                        )}

                        {(booking.referralCodeUsed ||
                          (booking.referralDiscountAmount ?? 0) > 0 ||
                          (booking.travelCreditApplied ?? 0) > 0) && (
                          <div className="p-2.5 rounded-xl bg-[#0F131B] border border-[#C9A243]/45 text-[11px] text-[#F3EFE4] flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1E1A11] border border-[#C9A243]/60 text-[#F2DC9B] font-bold uppercase tracking-wider text-[10px]">
                                <Gift className="w-3 h-3" />
                                {booking.referralCodeUsed
                                  ? `Referral: ${booking.referralCodeUsed}`
                                  : 'Travel Credit Applied'}
                              </span>
                              {booking.referrerName && (
                                <span className="text-chrome-light">
                                  Referrer:{' '}
                                  <strong className="text-white">{booking.referrerName}</strong>
                                </span>
                              )}
                              {(booking.referralDiscountAmount ?? 0) > 0 && (
                                <span className="text-emerald-300 font-semibold">
                                  -${(booking.referralDiscountAmount ?? 0).toFixed(2)} Travel Discount
                                </span>
                              )}
                              {(booking.travelCreditApplied ?? 0) > 0 && (
                                <span className="text-emerald-300 font-semibold">
                                  -${(booking.travelCreditApplied ?? 0).toFixed(2)} Credit Used
                                </span>
                              )}
                            </div>
                            {booking.referralCodeUsed && (
                              <span
                                className={`font-bold uppercase text-[10px] ${
                                  booking.referralRewardFulfilled
                                    ? 'text-emerald-300'
                                    : 'text-amber-300'
                                }`}
                              >
                                {booking.referralRewardFulfilled
                                  ? '+$10 Credited'
                                  : 'Pending Completion Credit'}
                              </span>
                            )}
                          </div>
                        )}

                        {status === 'en_route' && booking.etaNote && (
                          <div className="px-3.5 py-2 rounded-xl bg-info-surface border border-info-border text-info text-xs font-semibold flex items-center gap-2">
                            <Car className="w-4 h-4 shrink-0" />
                            <span>Live ETA sent to client: "{booking.etaNote}"</span>
                          </div>
                        )}

                        {/* Quick ETA composer when accepted or en_route */}
                        {(status === 'accepted' || status === 'en_route') && (
                          <div className="p-3.5 rounded-xl bg-[#0F131B] border border-primary/40 space-y-2.5">
                            <label className="block text-[10px] font-bold uppercase tracking-widest text-primary-light">
                              Optional Quick ETA / Dispatch Note (Included in En Route Email)
                            </label>
                            <div className="flex flex-wrap gap-1.5">
                              {ETA_PRESETS.map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() =>
                                    setEtaDrafts((prev) => ({ ...prev, [booking.id]: preset }))
                                  }
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                                    etaValue === preset
                                      ? 'bg-primary text-on-primary border-primary'
                                      : 'bg-[#182030] text-chrome-light border-primary/30 hover:border-primary'
                                  }`}
                                >
                                  {preset}
                                </button>
                              ))}
                            </div>
                            <input
                              type="text"
                              value={etaValue}
                              onChange={(e) =>
                                setEtaDrafts((prev) => ({
                                  ...prev,
                                  [booking.id]: e.target.value,
                                }))
                              }
                              placeholder="Custom ETA note (e.g. 12 mins away, silver SUV)"
                              className="w-full px-3 py-2 rounded-lg bg-[#161D2B] text-white placeholder:text-chrome-light/50 text-xs border border-primary/30 focus:outline-none focus:border-primary"
                            />
                          </div>
                        )}
                      </div>

                      {/* 1-Thumb Primary Dispatch Progression Controls */}
                      <div className="space-y-2.5 pt-2">
                        {status === 'accepted' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuickTransition(booking, 'en_route', {
                                etaNote: etaValue.trim() || 'On the way now — see you shortly!',
                                note: etaValue.trim() || undefined,
                              })
                            }
                            className="btn-enamel-red w-full py-3.5 px-4 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 min-h-[50px] cursor-pointer disabled:opacity-60"
                          >
                            <Car className="w-4 h-4" />
                            <span>
                              {isBusy ? 'Updating...' : 'Mark En Route & Email Client'}
                            </span>
                          </button>
                        )}

                        {status === 'en_route' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleQuickTransition(booking, 'arrived')}
                            className="btn-enamel-red w-full py-3.5 px-4 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 min-h-[50px] cursor-pointer disabled:opacity-60"
                          >
                            <MapPin className="w-4 h-4" />
                            <span>
                              {isBusy ? 'Updating...' : 'Mark Arrived on Location'}
                            </span>
                          </button>
                        )}

                        {status === 'arrived' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleQuickTransition(booking, 'completed')}
                            className="btn-enamel-red w-full py-3.5 px-4 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 min-h-[50px] cursor-pointer disabled:opacity-60"
                          >
                            <FileCheck className="w-4 h-4" />
                            <span>
                              {isBusy
                                ? 'Sending Receipt...'
                                : 'Complete & Send Official FL Receipt'}
                            </span>
                          </button>
                        )}

                        {/* Quick Utility Strip (Call, Navigate, Chat, Edit, Cancel) */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <a
                            href={`tel:${booking.clientPhone.replace(/\D/g, '')}`}
                            className="btn-enamel-navy py-2.5 px-3 rounded-xl text-[11px] font-bold uppercase tracking-wider text-primary-light inline-flex items-center justify-center gap-1.5 min-h-[42px]"
                          >
                            <Phone className="w-3.5 h-3.5" /> Call
                          </a>
                          <a
                            href={mapsHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-enamel-navy py-2.5 px-3 rounded-xl text-[11px] font-bold uppercase tracking-wider text-primary-light inline-flex items-center justify-center gap-1.5 min-h-[42px]"
                          >
                            <Navigation className="w-3.5 h-3.5" /> Maps
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              openCustomerDirectMessages({
                                email: booking.clientEmail,
                                uid: booking.userId,
                              })
                            }
                            className="btn-enamel-navy py-2.5 px-3 rounded-xl text-[11px] font-bold uppercase tracking-wider text-primary-light inline-flex items-center justify-center gap-1.5 min-h-[42px] cursor-pointer relative"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Message</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditQuoteForBooking(booking)}
                            className="btn-enamel-navy py-2.5 px-3 rounded-xl text-[11px] font-bold uppercase tracking-wider text-chrome-light hover:text-primary-light inline-flex items-center justify-center gap-1.5 min-h-[42px] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Quote
                          </button>
                        </div>

                        {/* Quick Payment Status / Mark Paid Row */}
                        {booking.paymentStatus !== 'paid' && (
                          <div className="p-3 rounded-xl bg-[#0F131B] border border-primary/35 space-y-2">
                            {markPaidOpenId === booking.id ? (
                              <div className="space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <select
                                    value={markPaidMethod}
                                    onChange={(e) =>
                                      setMarkPaidMethod(e.target.value as PaymentMethodId)
                                    }
                                    className="bg-[#161D2B] text-white text-xs px-2.5 py-2 rounded-lg border border-primary/40 flex-1"
                                  >
                                    <option value="cashapp">Cash App</option>
                                    <option value="zelle">Zelle</option>
                                    <option value="venmo">Venmo</option>
                                    <option value="paypal">PayPal</option>
                                    <option value="chime">Chime Pay Anyone</option>
                                    <option value="in_person">Paid in Person</option>
                                  </select>
                                  <input
                                    type="text"
                                    value={markPaidRef}
                                    onChange={(e) => setMarkPaidRef(e.target.value)}
                                    placeholder="Ref / handle (optional)"
                                    className="bg-[#161D2B] text-white text-xs px-2.5 py-2 rounded-lg border border-primary/40 flex-1"
                                  />
                                </div>
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setMarkPaidOpenId(null)}
                                    className="px-3 py-1.5 rounded-lg text-xs text-chrome-light cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={async () => {
                                      setBusyId(booking.id);
                                      try {
                                        await onMarkBookingPaid(
                                          booking,
                                          markPaidMethod,
                                          markPaidRef.trim() || undefined
                                        );
                                        setMarkPaidOpenId(null);
                                        setMarkPaidRef('');
                                      } finally {
                                        setBusyId(null);
                                      }
                                    }}
                                    className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold uppercase cursor-pointer"
                                  >
                                    Confirm Paid (${booking.estimatedTotal.toFixed(2)})
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] text-chrome-light">
                                  {booking.paymentStatus === 'submitted_verification'
                                    ? `Client submitted ${
                                        booking.paymentMethod
                                          ? PAYMENT_METHOD_LABELS[booking.paymentMethod]
                                          : 'payment'
                                      }${booking.paymentReference ? ` (${booking.paymentReference})` : ''}`
                                    : `Balance Due: $${booking.estimatedTotal.toFixed(2)}`}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMarkPaidMethod(booking.paymentMethod || 'cashapp');
                                    setMarkPaidRef(booking.paymentReference || '');
                                    setMarkPaidOpenId(booking.id);
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-primary/20 hover:bg-primary/30 text-primary-light border border-primary/50 text-[11px] font-bold uppercase tracking-wider cursor-pointer"
                                >
                                  {booking.paymentStatus === 'submitted_verification'
                                    ? 'Verify Paid'
                                    : 'Mark Paid'}
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Inline Cancel & Free Slot Confirmation */}
                        {confirmCancelId === booking.id ? (
                          <div className="p-3 rounded-xl bg-error-surface border border-error-border flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-error">
                              Cancel &amp; unlock {booking.timeSlot}?
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(null)}
                                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-secondary border border-border cursor-pointer"
                              >
                                Keep
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleQuickTransition(booking, 'cancelled', {
                                    cancelReason: 'Cancelled by Notary Dispatch',
                                  })
                                }
                                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-error text-white cursor-pointer"
                              >
                                Confirm Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(booking.id)}
                            className="w-full py-2 text-[11px] font-bold uppercase tracking-wider text-text-secondary hover:text-error transition-colors cursor-pointer"
                          >
                            Cancel Appointment &amp; Free Slot
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================================================================
            TAB 2: PENDING INQUIRIES & QUOTES
           ================================================================ */}
        {activeTab === 'pending' && (
          <div className="space-y-8">
            {/* Sub-section A: Unconfirmed Bookings & Sent Quotes */}
            <div className="space-y-4">
              <div>
                <h2 className="font-slab text-2xl font-bold text-secondary">
                  Pending Bookings &amp; Travel Quotes
                </h2>
                <p className="text-xs sm:text-sm text-text-secondary">
                  Review new client bookings, send an updated travel/act quote for approval, or
                  use <strong>Owner Override</strong> to immediately confirm and lock the hourly slot.
                </p>
              </div>

              {pendingBookings.length === 0 ? (
                <div className="card-chrome-enamel rounded-2xl p-8 text-center">
                  <p className="text-sm text-text-secondary">
                    No unconfirmed bookings waiting right now.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {pendingBookings.map((booking) => {
                    const status = normalizeBookingStatus(booking.status);
                    const srv = NOTARY_SERVICES.find((s) => s.id === booking.serviceId);
                    const isBusy = busyId === booking.id;
                    const unread = booking.unreadByOwnerCount || 0;

                    return (
                      <article
                        key={booking.id}
                        className="card-chrome-enamel-featured rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3.5">
                          <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-border/70">
                            <div>
                              <span className="font-mono text-xs font-bold text-primary">
                                #{booking.id}
                              </span>
                              <h3 className="font-slab text-lg font-bold text-secondary mt-0.5">
                                {booking.clientName}
                              </h3>
                              <p className="text-xs text-text-secondary">
                                {booking.clientPhone} &bull; {booking.clientEmail}
                              </p>
                            </div>
                            <span
                              className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${getStatusPillClasses(
                                status
                              )}`}
                            >
                              {STATUS_META[status].shortLabel}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5 text-xs">
                            <div className="p-3 rounded-xl bg-surface-muted/80 border border-border/60">
                              <span className="text-[10px] font-bold uppercase text-text-secondary">
                                Requested Slot
                              </span>
                              <p className="font-bold text-secondary mt-0.5">
                                {booking.date} &bull;{' '}
                                <span className="font-mono text-primary">{booking.timeSlot}</span>
                              </p>
                            </div>
                            <div className="p-3 rounded-xl bg-surface-muted/80 border border-border/60">
                              <span className="text-[10px] font-bold uppercase text-text-secondary">
                                Current Quote
                              </span>
                              <p className="font-mono font-bold text-secondary mt-0.5">
                                ${booking.estimatedTotal.toFixed(2)}{' '}
                                <span className="font-sans font-normal text-[11px] text-text-secondary">
                                  (${booking.estimatedNotaryFee} + ${booking.estimatedTravelFee})
                                </span>
                              </p>
                            </div>
                          </div>

                          <p className="text-xs text-secondary">
                            <strong>Service:</strong> {srv?.name || booking.serviceId} &times;{' '}
                            {booking.quantity}
                            <br />
                            <strong>Address:</strong> {booking.customAddress}
                          </p>

                          {booking.additionalNotes && (
                            <p className="text-xs text-text-secondary bg-surface-muted/60 rounded-lg px-3 py-2 border border-border/50">
                              <strong className="text-secondary">Client Notes:</strong>{' '}
                              {booking.additionalNotes}
                            </p>
                          )}

                          {(booking.referralCodeUsed ||
                            (booking.referralDiscountAmount ?? 0) > 0 ||
                            (booking.travelCreditApplied ?? 0) > 0) && (
                            <div className="p-2.5 rounded-xl bg-[#0F131B] border border-[#C9A243]/45 text-[11px] text-[#F3EFE4] flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1E1A11] border border-[#C9A243]/60 text-[#F2DC9B] font-bold uppercase tracking-wider text-[10px]">
                                  <Gift className="w-3 h-3" />
                                  {booking.referralCodeUsed
                                    ? `Code: ${booking.referralCodeUsed}`
                                    : 'Travel Credit'}
                                </span>
                                {booking.referrerName && (
                                  <span className="text-chrome-light">
                                    Referrer:{' '}
                                    <strong className="text-white">{booking.referrerName}</strong>
                                  </span>
                                )}
                                {(booking.referralDiscountAmount ?? 0) > 0 && (
                                  <span className="text-emerald-300 font-semibold">
                                    -${(booking.referralDiscountAmount ?? 0).toFixed(2)} Travel
                                  </span>
                                )}
                                {(booking.travelCreditApplied ?? 0) > 0 && (
                                  <span className="text-emerald-300 font-semibold">
                                    -${(booking.travelCreditApplied ?? 0).toFixed(2)} Credit
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-amber-300 font-semibold">
                                FL Ch. 117 Compliant
                              </span>
                            </div>
                          )}

                          {status === 'quote_sent' && booking.pendingQuote && (
                            <div className="p-3 rounded-xl bg-[#0F131B] border border-primary/50 text-xs text-chrome-light">
                              <span className="text-primary-light font-bold uppercase tracking-wider text-[10px] block">
                                {booking.paymentStatus === 'submitted_verification'
                                  ? 'Payment Submitted — Verify to Lock Slot'
                                  : 'Quote Sent — Awaiting Client Payment'}
                              </span>
                              Sent {formatShortTimestamp(booking.pendingQuote.sentAt)} for{' '}
                              <strong className="text-white">
                                ${booking.pendingQuote.total.toFixed(2)}
                              </strong>
                              {booking.pendingQuote.note && ` — "${booking.pendingQuote.note}"`}
                            </div>
                          )}

                          {booking.paymentStatus === 'submitted_verification' && (
                            <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#1E1A11] to-[#131B29] border-2 border-[#D4B46A] text-xs space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold uppercase tracking-wider text-[#F2DC9B] inline-flex items-center gap-1.5">
                                  <Wallet className="w-4 h-4" /> Verify Payment to Lock Slot
                                </span>
                                <span className="font-mono font-bold text-white">
                                  ${booking.estimatedTotal.toFixed(2)}
                                </span>
                              </div>
                              <p className="text-chrome-light">
                                Method:{' '}
                                <strong className="text-white">
                                  {booking.paymentMethod
                                    ? PAYMENT_METHOD_LABELS[booking.paymentMethod]
                                    : 'Mobile Payment'}
                                </strong>
                                {booking.paymentReference && (
                                  <>
                                    {' '}
                                    &bull; Ref / Handle:{' '}
                                    <strong className="text-[#F2DC9B]">
                                      {booking.paymentReference}
                                    </strong>
                                  </>
                                )}
                              </p>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={async () => {
                                  setBusyId(booking.id);
                                  try {
                                    await onVerifyPaymentAndLock(booking);
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                                className="btn-enamel-red w-full py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>
                                  {isBusy
                                    ? 'Verifying...'
                                    : 'Verify Payment & Confirm / Lock Slot'}
                                </span>
                              </button>
                            </div>
                          )}

                          {booking.pendingQuote?.status === 'declined' && (
                            <div className="p-3 rounded-xl bg-warning-surface border border-warning-border text-warning text-xs font-semibold">
                              Client declined the previous quote update. Adjust fees or chat below.
                            </div>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="space-y-2 pt-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => openEditQuoteForBooking(booking)}
                              className="btn-enamel-navy py-3 px-3.5 rounded-xl text-xs font-bold uppercase tracking-wider text-primary-light inline-flex items-center justify-center gap-1.5 min-h-[46px] cursor-pointer"
                            >
                              <DollarSign className="w-4 h-4" />
                              <span>Convert / Edit Quote</span>
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleQuickTransition(booking, 'accepted', {
                                  note: 'Owner Override: Confirmed & Slot Locked',
                                })
                              }
                              className="btn-enamel-red py-3 px-3.5 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 min-h-[46px] cursor-pointer disabled:opacity-60"
                            >
                              <ShieldCheck className="w-4 h-4" />
                              <span>
                                {isBusy ? 'Locking...' : 'Force Confirm & Lock Slot'}
                              </span>
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                openCustomerDirectMessages({
                                  email: booking.clientEmail,
                                  uid: booking.userId,
                                })
                              }
                              className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>Message Client</span>
                            </button>

                            {confirmCancelId === booking.id ? (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelId(null)}
                                  className="text-xs text-text-secondary hover:text-secondary cursor-pointer"
                                >
                                  Keep
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleQuickTransition(booking, 'cancelled', {
                                      cancelReason: 'Declined / cancelled by Notary Dispatch',
                                    })
                                  }
                                  className="text-xs font-bold text-error cursor-pointer"
                                >
                                  Confirm Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(booking.id)}
                                className="text-xs font-semibold text-text-secondary hover:text-error cursor-pointer"
                              >
                                Cancel Request
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Sub-section B: Contact & After-Hours Inquiries */}
            <div className="space-y-4">
              <div>
                <h3 className="font-slab text-xl font-bold text-secondary">
                  Contact &amp; Custom Out-of-Zone Inquiries ({inquiries.length})
                </h3>
                <p className="text-xs text-text-secondary">
                  Convert any inquiry into a formal quote or force-confirm directly onto your
                  schedule.
                </p>
              </div>

              {inquiries.length === 0 ? (
                <div className="card-chrome-enamel rounded-2xl p-8 text-center">
                  <p className="text-sm text-text-secondary">No open contact inquiries.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {inquiries.map((inq) => {
                    const isLoanQuote = inq.inquiryType === 'loan_signing_quote';
                    const lsd = inq.loanSigningDetails;
                    return (
                    <article
                      key={inq.id}
                      className={`${
                        isLoanQuote ? 'card-chrome-enamel-featured' : 'card-chrome-enamel'
                      } rounded-2xl p-5 flex flex-col justify-between gap-4`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-border/60">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs font-bold text-primary">
                                {inq.id}
                              </span>
                              {isLoanQuote && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1E1A11] border border-[#C9A243] text-[#F2DC9B] text-[10px] font-bold uppercase tracking-wider">
                                  <Award className="w-3 h-3" />
                                  Loan Signing Quote (NNA)
                                </span>
                              )}
                            </div>
                            <h4 className="font-slab text-lg font-bold text-secondary mt-0.5">
                              {lsd ? `${lsd.companyName} — ${inq.name}` : inq.name}
                            </h4>
                            <p className="text-xs text-text-secondary">
                              {inq.phone} &bull; {inq.email}
                            </p>
                          </div>
                          <span className="text-[11px] text-text-secondary">
                            {formatShortTimestamp(inq.createdAt)}
                          </span>
                        </div>
                        {lsd ? (
                          <div className="space-y-2.5 text-xs">
                            <div className="grid grid-cols-2 gap-2">
                              <div className="p-2.5 rounded-xl bg-surface-muted/80 border border-border/60">
                                <span className="text-[10px] font-bold uppercase text-text-secondary block">
                                  Signing Type
                                </span>
                                <span className="font-bold text-secondary">{lsd.signingType}</span>
                              </div>
                              <div className="p-2.5 rounded-xl bg-surface-muted/80 border border-border/60">
                                <span className="text-[10px] font-bold uppercase text-text-secondary block">
                                  Target Date / Time
                                </span>
                                <span className="font-bold text-secondary">
                                  {lsd.targetDate} &bull; {lsd.targetTime}
                                </span>
                              </div>
                              <div className="col-span-2 p-2.5 rounded-xl bg-surface-muted/80 border border-border/60">
                                <span className="text-[10px] font-bold uppercase text-text-secondary block">
                                  Signing City / ZIP
                                </span>
                                <span className="font-bold text-secondary">{lsd.cityZip}</span>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {lsd.eDocsPrintingNeeded && (
                                <span className="px-2 py-0.5 rounded-md bg-[#0F131B] text-[#F2DC9B] border border-primary/40 text-[10px] font-bold uppercase">
                                  E-Docs / Printing
                                </span>
                              )}
                              {lsd.scanBacksRequired && (
                                <span className="px-2 py-0.5 rounded-md bg-[#0F131B] text-[#F2DC9B] border border-primary/40 text-[10px] font-bold uppercase">
                                  Scan-Backs Required
                                </span>
                              )}
                              {lsd.courierDrop && (
                                <span className="px-2 py-0.5 rounded-md bg-[#0F131B] text-[#F2DC9B] border border-primary/40 text-[10px] font-bold uppercase">
                                  FedEx / UPS Drop
                                </span>
                              )}
                            </div>
                            {lsd.additionalNotes && (
                              <p className="text-xs text-secondary whitespace-pre-line leading-relaxed bg-surface-muted/70 p-3 rounded-xl border border-border/50">
                                <strong className="text-secondary">Notes:</strong>{' '}
                                {lsd.additionalNotes}
                              </p>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs sm:text-sm text-secondary whitespace-pre-line leading-relaxed bg-surface-muted/70 p-3.5 rounded-xl border border-border/50">
                            {inq.message}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openConvertForInquiry(inq)}
                            className="btn-enamel-red px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer min-h-[42px]"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Convert to Quote / Force Confirm</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              openCustomerDirectMessages({
                                email: inq.email,
                                uid: inq.userId,
                              })
                            }
                            className="btn-enamel-navy px-3.5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-primary-light inline-flex items-center gap-1.5 cursor-pointer min-h-[42px]"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Message Client</span>
                          </button>
                        </div>

                        {confirmDeleteInquiryId === inq.id ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteInquiryId(null)}
                              className="text-xs text-text-secondary cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteInquiry(inq.id);
                                setConfirmDeleteInquiryId(null);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-error text-white text-xs font-bold cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteInquiryId(inq.id)}
                            className="p-2 rounded-lg text-text-secondary hover:text-error hover:bg-error-surface transition-colors cursor-pointer"
                            aria-label="Delete inquiry"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================
            TAB 3: MESSAGES (PERSISTENT 1-ON-1 CUSTOMER INBOX)
           ================================================================ */}
        {activeTab === 'messages' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h2 className="font-slab text-2xl font-bold text-secondary">
                  Client Messages Inbox
                </h2>
                <p className="text-xs sm:text-sm text-text-secondary">
                  Persistent 1-on-1 conversations with every customer — full message history
                  stays saved permanently regardless of booking or quote status.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search
                  className="w-4 h-4 text-primary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={threadSearch}
                  onChange={(e) => setThreadSearch(e.target.value)}
                  placeholder="Search client name or email..."
                  className="input-vellum w-full pl-9 pr-3 py-2 text-xs sm:text-sm min-h-[42px]"
                />
              </div>
            </div>

            {filteredOwnerThreads.length === 0 ? (
              <div className="card-chrome-enamel rounded-2xl p-10 text-center">
                <MessageSquare className="w-10 h-10 text-primary/50 mx-auto mb-2" />
                <p className="text-sm text-text-secondary">
                  {threadSearch.trim()
                    ? `No customer conversations matching "${threadSearch}".`
                    : 'No customer conversations yet. Conversations appear here automatically when a customer messages, books, or sends an inquiry.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Persistent Customer Conversation List */}
                <div className="lg:col-span-4 space-y-2 max-h-[620px] overflow-y-auto pr-1">
                  {filteredOwnerThreads.map((t) => {
                    const isSelected = activeDirectThread?.id === t.id;
                    const unread = t.unreadByOwnerCount || 0;
                    const stats = customerActivityStats.get(t.id);
                    const tsLabel = formatShortTimestamp(t.lastMessageAt || t.updatedAt || t.createdAt);

                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedThreadId(t.id)}
                        className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'card-navy-enamel text-on-secondary border-primary shadow-md'
                            : 'card-chrome-enamel text-text-primary hover:border-primary/70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-slab font-bold text-sm truncate ${
                                  isSelected ? 'text-primary-light' : 'text-secondary'
                                }`}
                              >
                                {t.customerName}
                              </span>
                              {unread > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-[#C62026] text-white text-[10px] font-mono font-bold shrink-0">
                                  {unread} new
                                </span>
                              )}
                            </div>
                            <p
                              className={`text-[11px] truncate ${
                                isSelected ? 'text-chrome-light' : 'text-text-secondary'
                              }`}
                            >
                              {t.customerEmail}
                            </p>
                          </div>
                          <span
                            className={`text-[10px] shrink-0 ${
                              isSelected ? 'text-chrome-light/80' : 'text-text-secondary'
                            }`}
                          >
                            {tsLabel}
                          </span>
                        </div>

                        <p
                          className={`text-xs mt-2 truncate ${
                            isSelected ? 'text-chrome-light/95' : 'text-text-secondary'
                          }`}
                        >
                          {t.lastMessagePreview
                            ? `${t.lastMessageSender === 'owner' ? 'You: ' : ''}${t.lastMessagePreview}`
                            : 'No messages yet — tap to start 1-on-1 chat'}
                        </p>

                        {stats && (stats.bookingsCount > 0 || stats.inquiriesCount > 0) && (
                          <div className="flex flex-wrap items-center gap-1.5 mt-2">
                            {stats.bookingsCount > 0 && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                                  isSelected
                                    ? 'bg-[#1A2131] text-primary-light border-primary/40'
                                    : 'bg-surface-muted text-secondary border-border'
                                }`}
                              >
                                {stats.bookingsCount} booking{stats.bookingsCount > 1 ? 's' : ''}
                              </span>
                            )}
                            {stats.inquiriesCount > 0 && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                                  isSelected
                                    ? 'bg-[#1A2131] text-primary-light border-primary/40'
                                    : 'bg-surface-muted text-secondary border-border'
                                }`}
                              >
                                {stats.inquiriesCount} open inquir{stats.inquiriesCount > 1 ? 'ies' : 'y'}
                              </span>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Active Persistent 1-on-1 Thread */}
                <div className="lg:col-span-8">
                  {activeDirectThread && (
                    <div className="space-y-3">
                      {(() => {
                        const stats = customerActivityStats.get(activeDirectThread.id);
                        const latestBooking = stats?.latestBooking;
                        return (
                          <div className="card-chrome-enamel rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <h3 className="font-slab font-bold text-base text-secondary">
                                {activeDirectThread.customerName}
                              </h3>
                              <p className="text-xs text-text-secondary">
                                {activeDirectThread.customerEmail}
                                {activeDirectThread.customerPhone
                                  ? ` · ${activeDirectThread.customerPhone}`
                                  : ''}
                                {latestBooking
                                  ? ` · Latest: #${latestBooking.id} (${latestBooking.date} ${latestBooking.timeSlot})`
                                  : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              {activeDirectThread.customerPhone && (
                                <a
                                  href={`tel:${activeDirectThread.customerPhone.replace(/\D/g, '')}`}
                                  className="btn-enamel-navy px-3 py-2 rounded-lg text-xs font-bold text-primary-light inline-flex items-center gap-1.5"
                                >
                                  <Phone className="w-3.5 h-3.5" /> Call
                                </a>
                              )}
                              {latestBooking && (
                                <button
                                  type="button"
                                  onClick={() => openEditQuoteForBooking(latestBooking)}
                                  className="btn-enamel-navy px-3 py-2 rounded-lg text-xs font-bold text-chrome-light hover:text-primary-light inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" /> Latest Quote
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      <DirectChatPanel
                        thread={activeDirectThread}
                        viewerRole="owner"
                        senderName="Georgina (NotarEez)"
                        onSendMessage={onSendDirectMessage}
                        onMarkRead={onMarkDirectThreadRead}
                        heightClassName="h-[460px] sm:h-[520px]"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================
            TAB 4: SCHEDULE & SLOT MANAGER
           ================================================================ */}
        {activeTab === 'schedule' && (
          <div className="space-y-8">
            {/* Section A: Daily Hourly Slot Lock Inspector */}
            <div className="card-chrome-enamel-featured rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/70 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                    Live Hourly Slot Control
                  </span>
                  <h2 className="font-slab text-2xl font-bold text-secondary mt-0.5">
                    Daily Slot Lock &amp; 1-Tap Block Manager
                  </h2>
                  <p className="text-xs text-text-secondary mt-1">
                    Confirmed appointments automatically lock their hourly slot. Tap any open hour
                    to manually block or unblock availability for a specific date.
                  </p>
                </div>

                {/* Date Switcher */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedScheduleDate(addDaysIso(selectedScheduleDate, -1))}
                    className="p-2.5 rounded-xl bg-surface border border-border hover:border-primary cursor-pointer"
                    aria-label="Previous day"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <input
                    type="date"
                    value={selectedScheduleDate}
                    onChange={(e) => setSelectedScheduleDate(e.target.value || todayIso)}
                    className="input-vellum px-3 py-2 text-xs font-mono font-bold min-h-[42px]"
                  />
                  <button
                    type="button"
                    onClick={() => setSelectedScheduleDate(addDaysIso(selectedScheduleDate, 1))}
                    className="p-2.5 rounded-xl bg-surface border border-border hover:border-primary cursor-pointer"
                    aria-label="Next day"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedScheduleDate(todayIso)}
                    className="btn-enamel-navy px-3 py-2.5 rounded-xl text-[11px] font-bold uppercase text-primary-light cursor-pointer"
                  >
                    Today
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-surface text-success border border-success-border">
                  <Lock className="w-3 h-3" /> Locked Confirmed
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning-surface text-warning border border-warning-border">
                  <Clock className="w-3 h-3" /> Pending Hold
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-error-surface text-error border border-error-border">
                  <Ban className="w-3 h-3" /> Manually Blocked
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-muted text-secondary border border-border">
                  <Unlock className="w-3 h-3" /> Open ({selectedDayOfWeek})
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                {ALL_TIME_SLOTS.map((slot) => {
                  const lockedBooking = bookings.find(
                    (b) =>
                      b.date === selectedScheduleDate &&
                      b.timeSlot === slot &&
                      isSlotLockedStatus(b.status)
                  );
                  const pendingHold = !lockedBooking
                    ? bookings.find((b) => {
                        const s = normalizeBookingStatus(b.status);
                        return (
                          b.date === selectedScheduleDate &&
                          b.timeSlot === slot &&
                          (s === 'pending_review' || s === 'quote_sent')
                        );
                      })
                    : undefined;
                  const blockKey = `${selectedScheduleDate}|${slot}`;
                  const isManuallyBlocked = Boolean(dateSlotBlocks[blockKey]);
                  const weeklyStatus = schedule[selectedDayOfWeek]?.[slot] || 'home';

                  if (lockedBooking) {
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() =>
                          openCustomerDirectMessages({
                            email: lockedBooking.clientEmail,
                            uid: lockedBooking.userId,
                          })
                        }
                        className="p-3 rounded-xl bg-success-surface border border-success-border text-left flex flex-col justify-between min-h-[82px] cursor-pointer hover:shadow-md transition-all"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-xs font-bold text-success">{slot}</span>
                          <Lock className="w-3.5 h-3.5 text-success shrink-0" />
                        </div>
                        <div className="mt-1">
                          <p className="text-[11px] font-bold text-secondary truncate">
                            {lockedBooking.clientName}
                          </p>
                          <p className="text-[10px] font-mono text-success">
                            #{lockedBooking.id}
                          </p>
                        </div>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => onToggleDateSlotBlock(selectedScheduleDate, slot)}
                      className={`p-3 rounded-xl border text-left flex flex-col justify-between min-h-[82px] transition-all cursor-pointer ${
                        isManuallyBlocked
                          ? 'bg-error-surface border-error-border text-error'
                          : pendingHold
                            ? 'bg-warning-surface border-warning-border text-warning'
                            : weeklyStatus === 'unavailable'
                              ? 'bg-surface-muted/60 border-border text-text-secondary opacity-70'
                              : 'bg-surface border-border hover:border-primary text-secondary'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-xs font-bold">{slot}</span>
                        {isManuallyBlocked ? (
                          <Ban className="w-3.5 h-3.5 shrink-0" />
                        ) : pendingHold ? (
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Unlock className="w-3.5 h-3.5 opacity-50 shrink-0" />
                        )}
                      </div>
                      <div className="mt-1">
                        {isManuallyBlocked ? (
                          <p className="text-[10px] font-bold uppercase">Blocked · Tap Unblock</p>
                        ) : pendingHold ? (
                          <p className="text-[10px] font-bold truncate">
                            Hold: {pendingHold.clientName}
                          </p>
                        ) : (
                          <p className="text-[10px] text-text-secondary">
                            {weeklyStatus === 'home'
                              ? 'Open · Tap Block'
                              : weeklyStatus === 'away'
                                ? 'Inquiry · Tap Block'
                                : 'Weekly Off · Tap Block'}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section B: Weekly Recurring Availability Grid */}
            <div className="card-chrome-enamel rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-slab text-xl font-bold text-secondary">
                    Weekly Recurring Schedule Template
                  </h3>
                  <p className="text-xs text-text-secondary">
                    Tap any cell to cycle: <strong>Online</strong> (standard booking) →{' '}
                    <strong>Away</strong> (inquiry required) → <strong>Off</strong> (disabled).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onScheduleChange(DEFAULT_WEEKLY_SCHEDULE)}
                  className="btn-enamel-navy px-3.5 py-2 rounded-xl text-xs font-bold text-primary-light inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Reset Defaults
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse min-w-[680px]">
                  <thead>
                    <tr className="bg-[#0F131B] text-primary-light">
                      <th className="p-2.5 text-left font-mono border border-primary/25">Hour</th>
                      {DAYS_OF_WEEK.map((day) => (
                        <th
                          key={day}
                          className="p-2.5 text-center font-condensed uppercase tracking-wider border border-primary/25"
                        >
                          {day.slice(0, 3)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ALL_TIME_SLOTS.map((slot) => (
                      <tr key={slot} className="border-b border-border/50">
                        <td className="p-2 font-mono font-bold text-secondary bg-surface-muted/60 whitespace-nowrap border-x border-border/50">
                          {slot}
                        </td>
                        {DAYS_OF_WEEK.map((day) => {
                          const st = schedule[day]?.[slot] || 'home';
                          return (
                            <td key={day} className="p-1 text-center border-r border-border/40">
                              <button
                                type="button"
                                onClick={() => toggleScheduleSlot(day, slot)}
                                className={`w-full py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                                  st === 'home'
                                    ? 'bg-success-surface text-success border border-success-border'
                                    : st === 'away'
                                      ? 'bg-warning-surface text-warning border border-warning-border'
                                      : 'bg-surface-muted text-text-secondary/60 border border-border'
                                }`}
                              >
                                {st === 'home' ? 'Online' : st === 'away' ? 'Away' : 'Off'}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            TAB 5: COMPLETED & AUDIT LOG
           ================================================================ */}
        {activeTab === 'completed' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-slab text-2xl font-bold text-secondary">
                  Completed Signings &amp; Resend Audit Log
                </h2>
                <p className="text-xs sm:text-sm text-text-secondary">
                  Itemized Florida statutory vs. mobile travel breakdowns, full status history, and
                  Resend email delivery IDs.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {(['completed', 'cancelled', 'all'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setAuditFilter(f)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer ${
                      auditFilter === f
                        ? 'btn-enamel-red text-on-primary'
                        : 'card-chrome-enamel text-secondary'
                    }`}
                  >
                    {f === 'all' ? 'All Records' : f}
                  </button>
                ))}
              </div>
            </div>

            {completedOrCancelledBookings.length === 0 ? (
              <div className="card-chrome-enamel rounded-2xl p-10 text-center">
                <Receipt className="w-10 h-10 text-primary/40 mx-auto mb-2" />
                <p className="text-sm text-text-secondary">
                  No bookings match this filter yet.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {completedOrCancelledBookings.map((booking) => {
                  const status = normalizeBookingStatus(booking.status);
                  const srv = NOTARY_SERVICES.find((s) => s.id === booking.serviceId);
                  const isExpanded = Boolean(expandedAuditIds[booking.id]);
                  const history = booking.statusHistory || [];
                  const emailLogs = booking.emailLog || [];

                  return (
                    <article
                      key={booking.id}
                      className="card-chrome-enamel rounded-2xl p-5 sm:p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-primary">
                              #{booking.id}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${getStatusPillClasses(
                                status
                              )}`}
                            >
                              {STATUS_META[status].label}
                            </span>
                            {booking.paymentStatus === 'paid' ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-950/90 text-emerald-300 border border-emerald-500/40">
                                Paid
                                {booking.paymentMethod
                                  ? ` · ${PAYMENT_METHOD_LABELS[booking.paymentMethod]}`
                                  : ''}
                                {booking.paymentReference ? ` (${booking.paymentReference})` : ''}
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-surface-muted text-text-secondary border border-border">
                                Unpaid
                              </span>
                            )}
                          </div>
                          <h3 className="font-slab text-lg font-bold text-secondary mt-1">
                            {booking.clientName} &bull; {booking.date} at {booking.timeSlot}
                          </h3>
                          <p className="text-xs text-text-secondary">
                            {srv?.name || booking.serviceId} &times; {booking.quantity} &bull;{' '}
                            {booking.customAddress}
                          </p>
                        </div>

                        {/* Itemized FL Statutory vs Travel Summary */}
                        <div className="card-navy-enamel rounded-xl px-4 py-3 text-on-secondary flex items-center gap-4 text-xs">
                          <div>
                            <span className="text-[10px] uppercase text-chrome-light block">
                              FL Statutory
                            </span>
                            <span className="font-mono font-bold">
                              ${booking.estimatedNotaryFee.toFixed(2)}
                            </span>
                          </div>
                          <div className="border-x border-primary/25 px-4">
                            <span className="text-[10px] uppercase text-chrome-light block">
                              Mobile Travel
                            </span>
                            <span className="font-mono font-bold">
                              ${booking.estimatedTravelFee.toFixed(2)}
                            </span>
                            {((booking.referralDiscountAmount ?? 0) > 0 ||
                              (booking.travelCreditApplied ?? 0) > 0) && (
                              <span className="block text-[9px] text-emerald-300 font-semibold">
                                Saved $
                                {(
                                  (booking.referralDiscountAmount ?? 0) +
                                  (booking.travelCreditApplied ?? 0)
                                ).toFixed(2)}{' '}
                                {booking.referralCodeUsed ? `(${booking.referralCodeUsed})` : '(Credit)'}
                              </span>
                            )}
                          </div>
                          <div>
                            <span className="text-[10px] uppercase text-primary-light block font-bold">
                              Total
                            </span>
                            <span className="font-mono font-bold text-base text-primary-light">
                              ${booking.estimatedTotal.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {(booking.referralCodeUsed ||
                        (booking.referralDiscountAmount ?? 0) > 0 ||
                        (booking.travelCreditApplied ?? 0) > 0) && (
                        <div className="px-3.5 py-2 rounded-xl bg-[#0F131B] border border-[#C9A243]/40 text-[11px] text-[#F3EFE4] flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[#F2DC9B] font-bold uppercase tracking-wider inline-flex items-center gap-1">
                              <Gift className="w-3.5 h-3.5" /> Referral / Travel Credit:
                            </span>
                            {booking.referralCodeUsed && (
                              <span>
                                Code <strong>{booking.referralCodeUsed}</strong>
                                {booking.referrerName ? ` (${booking.referrerName})` : ''}
                              </span>
                            )}
                            {(booking.referralDiscountAmount ?? 0) > 0 && (
                              <span className="text-emerald-300">
                                -${(booking.referralDiscountAmount ?? 0).toFixed(2)} Travel Discount
                              </span>
                            )}
                            {(booking.travelCreditApplied ?? 0) > 0 && (
                              <span className="text-emerald-300">
                                -${(booking.travelCreditApplied ?? 0).toFixed(2)} Travel Credit
                              </span>
                            )}
                          </div>
                          {booking.referralCodeUsed && (
                            <span
                              className={`font-bold uppercase text-[10px] ${
                                booking.referralRewardFulfilled
                                  ? 'text-emerald-300'
                                  : 'text-text-secondary'
                              }`}
                            >
                              {booking.referralRewardFulfilled
                                ? '+$10 Credited to Referrer'
                                : 'No Reward Credited'}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Action bar */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedAuditIds((prev) => ({
                              ...prev,
                              [booking.id]: !prev[booking.id],
                            }))
                          }
                          className="text-xs font-bold text-primary inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <History className="w-4 h-4" />
                          <span>
                            {isExpanded ? 'Hide' : 'Inspect'} Timeline ({history.length}) &amp;
                            Resend Emails ({emailLogs.length})
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>

                        <div className="flex items-center gap-2">
                          {status === 'completed' && (
                            <button
                              type="button"
                              onClick={() => onResendReceiptEmail(booking)}
                              className="btn-enamel-navy px-3 py-1.5 rounded-lg text-[11px] font-bold text-primary-light inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Mail className="w-3.5 h-3.5" /> Re-send FL Receipt
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              openCustomerDirectMessages({
                                email: booking.clientEmail,
                                uid: booking.userId,
                              })
                            }
                            className="btn-enamel-navy px-3 py-1.5 rounded-lg text-[11px] font-bold text-chrome-light inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" /> Messages
                          </button>

                          {confirmDeleteId === booking.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-xs text-text-secondary cursor-pointer"
                              >
                                Keep
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteBooking(booking.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-error text-white text-xs font-bold cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(booking.id)}
                              className="p-1.5 rounded-lg text-text-secondary hover:text-error cursor-pointer"
                              aria-label="Delete booking record"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Expanded Audit Panel */}
                      {isExpanded && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
                          {/* Status History */}
                          <div className="p-4 rounded-xl bg-surface-muted/80 border border-border/70 space-y-2.5">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-secondary flex items-center gap-1.5">
                              <History className="w-3.5 h-3.5 text-primary" /> Status History
                            </h4>
                            {history.length === 0 ? (
                              <p className="text-xs text-text-secondary">
                                Created {formatShortTimestamp(booking.createdAt)} (legacy record).
                              </p>
                            ) : (
                              <ol className="space-y-2">
                                {history.map((entry, idx) => (
                                  <li
                                    key={`${entry.timestamp}-${idx}`}
                                    className="text-xs border-l-2 border-primary/50 pl-3 py-0.5"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-bold text-secondary">
                                        {entry.label}
                                      </span>
                                      <span className="text-[10px] font-mono text-text-secondary">
                                        {formatShortTimestamp(entry.timestamp)}
                                      </span>
                                    </div>
                                    <span className="text-[10px] uppercase tracking-wider text-primary font-semibold">
                                      by {entry.actor}
                                    </span>
                                    {entry.note && (
                                      <p className="text-[11px] text-text-secondary mt-0.5">
                                        {entry.note}
                                      </p>
                                    )}
                                  </li>
                                ))}
                              </ol>
                            )}
                          </div>

                          {/* Resend Email Delivery Log */}
                          <div className="p-4 rounded-xl bg-[#0F131B] border border-primary/35 text-on-secondary space-y-2.5">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-primary-light flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5" /> Resend Transactional Email Log
                            </h4>
                            {emailLogs.length === 0 ? (
                              <p className="text-xs text-chrome-light/70">
                                No Resend deliveries recorded yet for this booking.
                              </p>
                            ) : (
                              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                                {emailLogs.map((log) => (
                                  <div
                                    key={log.id}
                                    className="p-2.5 rounded-lg bg-[#161D2B] border border-primary/20 text-[11px] space-y-1"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-mono font-bold text-primary-light">
                                        {log.event}
                                      </span>
                                      <span
                                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                                          log.status === 'sent'
                                            ? 'bg-emerald-900/70 text-emerald-300 border border-emerald-500/40'
                                            : log.status === 'simulated_dev'
                                              ? 'bg-amber-900/70 text-amber-200 border border-amber-500/40'
                                              : log.status === 'skipped_cooldown'
                                                ? 'bg-slate-800 text-slate-300 border border-slate-600'
                                                : 'bg-red-900/70 text-red-200 border border-red-500/40'
                                        }`}
                                      >
                                        {log.status}
                                      </span>
                                    </div>
                                    <p className="text-white/90 truncate">{log.subject}</p>
                                    <p className="text-chrome-light/70">
                                      To: {log.to} &bull; {formatShortTimestamp(log.timestamp)}
                                    </p>
                                    {log.resendMessageId && (
                                      <p className="font-mono text-[10px] text-primary-light/80 truncate">
                                        Resend ID: {log.resendMessageId}
                                      </p>
                                    )}
                                    {log.error && (
                                      <p className="text-red-300 text-[10px]">Error: {log.error}</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================================================================
            TAB 6: REFERRALS & PAYOUTS ($30+ PAYOUTS + TRAVEL CREDITS)
           ================================================================ */}
        {activeTab === 'referrals' && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-slab text-2xl font-bold text-secondary">
                  Get $10, Give $10 — Referral Program &amp; Payouts
                </h2>
                <p className="text-xs sm:text-sm text-text-secondary mt-1 max-w-2xl">
                  Manage $30+ payout requests (Zelle, CashApp, or Digital Gift Cards) and review or
                  manually adjust client Travel Credit balances. Credits are automatically issued
                  upon booking completion and strictly offset Mobile Travel Fees per Fla. Stat. Ch. 117.
                </p>
              </div>
              <div className="card-navy-enamel rounded-xl px-4 py-3 text-on-secondary flex items-center gap-5 text-xs">
                <div>
                  <span className="text-[10px] uppercase text-chrome-light block">
                    Pending Payouts
                  </span>
                  <span className="font-mono font-bold text-base text-primary-light">
                    {pendingPayouts.length}
                  </span>
                </div>
                <div className="border-l border-primary/25 pl-4">
                  <span className="text-[10px] uppercase text-chrome-light block">
                    Registered Referrers
                  </span>
                  <span className="font-mono font-bold text-base text-white">
                    {referralProfiles.length}
                  </span>
                </div>
              </div>
            </div>

            {/* Section A: Payout Requests Queue */}
            <div className="space-y-4">
              <h3 className="font-slab text-xl font-bold text-secondary flex items-center gap-2">
                <Wallet className="w-5 h-5 text-primary" />
                Payout Requests ({pendingPayouts.length} Pending)
              </h3>

              {payoutRequests.length === 0 ? (
                <div className="card-chrome-enamel rounded-2xl p-8 text-center">
                  <Gift className="w-9 h-9 text-primary/40 mx-auto mb-2" />
                  <p className="text-sm text-text-secondary">
                    No client payout requests submitted yet. Clients unlock payout requests once
                    their Travel Credit reaches $30.00.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {pendingPayouts.map((payout) => {
                    const isBusy = payoutBusyId === payout.id;
                    return (
                      <article
                        key={payout.id}
                        className="card-chrome-enamel-featured rounded-2xl p-5 space-y-3.5"
                      >
                        <div className="flex items-start justify-between gap-3 border-b border-border/70 pb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-primary">
                                #{payout.id}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-warning-surface text-warning border border-warning-border text-[10px] font-bold uppercase">
                                Pending Payout
                              </span>
                            </div>
                            <h4 className="font-slab text-lg font-bold text-secondary mt-1">
                              {payout.clientName}
                            </h4>
                            <p className="text-xs text-text-secondary">
                              Code: <strong className="font-mono">{payout.referralCode}</strong> &bull;{' '}
                              {payout.maskedEmail}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="font-mono text-2xl font-bold text-primary">
                              ${payout.amount.toFixed(2)}
                            </span>
                            <span className="block text-[10px] text-text-secondary">
                              {formatShortTimestamp(payout.createdAt)}
                            </span>
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-[#0F131B] border border-primary/40 text-xs text-chrome-light space-y-1">
                          <div>
                            <strong className="text-primary-light">Method:</strong>{' '}
                            <span className="text-white font-semibold">
                              {PAYOUT_METHOD_LABELS[payout.method]}
                            </span>
                          </div>
                          <div>
                            <strong className="text-primary-light">Send To:</strong>{' '}
                            <span className="text-white font-mono">{payout.destination}</span>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={payoutNotes[payout.id] || ''}
                            onChange={(e) =>
                              setPayoutNotes((prev) => ({ ...prev, [payout.id]: e.target.value }))
                            }
                            placeholder="Confirmation note / ref # (optional)"
                            className="input-vellum flex-1 px-3 py-2 text-xs min-h-[40px]"
                          />
                          <button
                            type="button"
                            disabled={isBusy || !onMarkPayoutPaid}
                            onClick={async () => {
                              if (!onMarkPayoutPaid) return;
                              setPayoutBusyId(payout.id);
                              try {
                                await onMarkPayoutPaid(
                                  payout,
                                  payoutNotes[payout.id]?.trim() || undefined
                                );
                              } finally {
                                setPayoutBusyId(null);
                              }
                            }}
                            className="btn-enamel-red px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 min-h-[40px] cursor-pointer disabled:opacity-60"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{isBusy ? 'Processing...' : 'Mark as Paid'}</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}

                  {paidPayouts.map((payout) => (
                    <article
                      key={payout.id}
                      className="card-chrome-enamel rounded-2xl p-5 space-y-2 opacity-85"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-primary">
                              #{payout.id}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-success-surface text-success border border-success-border text-[10px] font-bold uppercase">
                              Paid
                            </span>
                          </div>
                          <h4 className="font-slab text-base font-bold text-secondary mt-1">
                            {payout.clientName} ({payout.referralCode})
                          </h4>
                          <p className="text-xs text-text-secondary">
                            {PAYOUT_METHOD_LABELS[payout.method]} &bull; {payout.destination}
                          </p>
                          {payout.ownerNote && (
                            <p className="text-[11px] text-secondary mt-1">
                              Note: {payout.ownerNote}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <span className="font-mono text-lg font-bold text-success">
                            ${payout.amount.toFixed(2)}
                          </span>
                          <span className="block text-[10px] text-text-secondary">
                            Paid {formatShortTimestamp(payout.paidAt)}
                          </span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* Section B: Client Referral Directory & Manual Balance Adjustments */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-slab text-xl font-bold text-secondary flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-primary" />
                  Client Referral Directory &amp; Travel Credit Balances
                </h3>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={referralSearch}
                    onChange={(e) => setReferralSearch(e.target.value)}
                    placeholder="Search name, code, or email..."
                    className="input-vellum w-full pl-9 pr-3 py-2 text-xs min-h-[40px]"
                  />
                </div>
              </div>

              {filteredReferralProfiles.length === 0 ? (
                <div className="card-chrome-enamel rounded-2xl p-8 text-center">
                  <p className="text-sm text-text-secondary">
                    {referralProfiles.length === 0
                      ? 'No client referral profiles created yet. Profiles appear automatically when clients register.'
                      : 'No referral profiles match your search.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredReferralProfiles.map((profile) => {
                    const userRefs = referrals.filter((r) => r.referrerUid === profile.uid);
                    const completedCount = userRefs.filter((r) => r.status === 'completed').length;
                    const pendingCount = userRefs.filter((r) => r.status === 'pending').length;
                    const isBusy = creditBusyUid === profile.uid;
                    const customDraft = customCreditDrafts[profile.uid] ?? '';

                    const runAdjust = async (delta: number) => {
                      if (!onAdjustReferralCredit || !Number.isFinite(delta) || delta === 0) return;
                      setCreditBusyUid(profile.uid);
                      try {
                        await onAdjustReferralCredit(profile, delta);
                        setCustomCreditDrafts((prev) => ({ ...prev, [profile.uid]: '' }));
                      } finally {
                        setCreditBusyUid(null);
                      }
                    };

                    return (
                      <article
                        key={profile.uid}
                        className="card-chrome-enamel rounded-2xl p-5 space-y-3.5"
                      >
                        <div className="flex items-start justify-between gap-3 border-b border-border/70 pb-3">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2.5 py-0.5 rounded-full bg-[#0F131B] border border-[#C9A243] text-[#F2DC9B] font-mono text-xs font-bold">
                                {profile.referralCode}
                              </span>
                              <span className="text-[11px] text-text-secondary">
                                {completedCount} completed &bull; {pendingCount} pending
                              </span>
                            </div>
                            <h4 className="font-slab text-base font-bold text-secondary mt-1">
                              {profile.name}
                            </h4>
                            <p className="text-xs text-text-secondary">{profile.maskedEmail}</p>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] font-bold uppercase text-text-secondary block">
                              Travel Credit
                            </span>
                            <span className="font-mono text-xl font-bold text-primary">
                              ${(profile.travelCreditBalance || 0).toFixed(2)}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy || !onAdjustReferralCredit}
                              onClick={() => runAdjust(10)}
                              className="px-2.5 py-1.5 rounded-lg bg-success-surface text-success border border-success-border text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              +$10
                            </button>
                            <button
                              type="button"
                              disabled={
                                isBusy ||
                                !onAdjustReferralCredit ||
                                (profile.travelCreditBalance || 0) <= 0
                              }
                              onClick={() => runAdjust(-10)}
                              className="px-2.5 py-1.5 rounded-lg bg-error-surface text-error border border-error-border text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              -$10
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              step="1"
                              placeholder="+/- $"
                              value={customDraft}
                              onChange={(e) =>
                                setCustomCreditDrafts((prev) => ({
                                  ...prev,
                                  [profile.uid]: e.target.value,
                                }))
                              }
                              className="input-vellum w-20 px-2.5 py-1.5 text-xs font-mono"
                            />
                            <button
                              type="button"
                              disabled={isBusy || !customDraft.trim() || !onAdjustReferralCredit}
                              onClick={() => runAdjust(Number(customDraft))}
                              className="btn-enamel-navy px-3 py-1.5 rounded-lg text-[11px] font-bold text-primary-light cursor-pointer disabled:opacity-50"
                            >
                              Apply
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ================================================================
          MODAL: CONVERT / EDIT QUOTE & OWNER OVERRIDE
         ================================================================ */}
      {quoteModalTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Convert or Edit Quote"
        >
          <div className="card-chrome-enamel-featured rounded-2xl max-w-xl w-full p-6 sm:p-7 space-y-5 my-auto shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-border/70 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                  Florida Statutory Quote Builder
                </span>
                <h3 className="font-slab text-xl font-bold text-secondary">
                  {quoteModalTarget.kind === 'booking'
                    ? `Edit Quote · #${quoteModalTarget.booking.id}`
                    : `Convert Inquiry · ${quoteModalTarget.inquiry.name}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQuoteModalTarget(null)}
                className="p-1.5 rounded-lg text-text-secondary hover:text-secondary cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1">
                  Florida Statutory Notarial Act (Capped by Fla. Stat. Ch. 117)
                </label>
                <select
                  value={qServiceId}
                  onChange={(e) => setQServiceId(e.target.value)}
                  className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
                >
                  {NOTARY_SERVICES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — ${s.fee} max
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1">
                  Act Count (${selectedQService.fee}/act)
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={qQuantity}
                  onChange={(e) => setQQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="input-vellum w-full px-3.5 py-2.5 text-sm font-mono min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1">
                  Flat Mobile Travel Fee ($)
                </label>
                <input
                  type="number"
                  min={0}
                  max={500}
                  step="1"
                  value={qTravelFee}
                  onChange={(e) => setQTravelFee(e.target.value)}
                  className="input-vellum w-full px-3.5 py-2.5 text-sm font-mono min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1">
                  Appointment Date
                </label>
                <input
                  type="date"
                  value={qDate}
                  onChange={(e) => setQDate(e.target.value)}
                  className="input-vellum w-full px-3.5 py-2.5 text-sm font-mono min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1">
                  Hourly Time Slot
                </label>
                <select
                  value={qTimeSlot}
                  onChange={(e) => setQTimeSlot(e.target.value)}
                  className="input-vellum w-full px-3.5 py-2.5 text-sm font-mono min-h-[44px]"
                >
                  {ALL_TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1">
                  Signing Address / Venue
                </label>
                <input
                  type="text"
                  value={qAddress}
                  onChange={(e) => setQAddress(e.target.value)}
                  placeholder="Street address, city, FL ZIP (or hospital/room)"
                  className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1">
                  Note to Client (Optional — Shown in Quote Email &amp; Portal)
                </label>
                <input
                  type="text"
                  value={qNote}
                  onChange={(e) => setQNote(e.target.value)}
                  placeholder="e.g. Includes after-hours mobile dispatch to Winter Haven Hospital"
                  className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
            </div>

            {isSlotConflictingInModal && (
              <div className="p-3 rounded-xl bg-warning-surface border border-warning-border text-warning text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Heads up: <strong>{qDate} at {qTimeSlot}</strong> is currently locked by{' '}
                  <strong>{isSlotConflictingInModal.clientName}</strong> (#
                  {isSlotConflictingInModal.id}). Pick another hour or override intentionally.
                </span>
              </div>
            )}

            {/* Itemized Florida Compliance Preview */}
            <div className="card-navy-enamel rounded-xl p-4 text-on-secondary space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-chrome-light">
                  Statutory Notarial Act Fee ({qQuantity} &times; ${selectedQService.fee})
                </span>
                <span className="font-mono font-bold">${computedQNotaryFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-chrome-light">
                  Agreed Mobile Travel &amp; Convenience Fee
                </span>
                <span className="font-mono font-bold">${parsedQTravelFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-primary/30 text-sm font-bold text-primary-light">
                <span>Total Quote</span>
                <span className="font-mono">${computedQTotal.toFixed(2)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={qSubmitting}
                onClick={() => handleQuoteModalSubmit('quote_sent')}
                className="btn-enamel-navy py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider text-primary-light inline-flex items-center justify-center gap-2 min-h-[48px] cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>Send Quote for Approval</span>
              </button>
              <button
                type="button"
                disabled={qSubmitting}
                onClick={() => handleQuoteModalSubmit('accepted')}
                className="btn-enamel-red py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 min-h-[48px] cursor-pointer disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Override: Force Confirm &amp; Lock</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          MODAL: OWNER SECURITY SETTINGS
         ================================================================ */}
      {showSecurityModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Owner Security Settings"
        >
          <form
            onSubmit={handleSaveCredentials}
            className="card-chrome-enamel-featured rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border/70 pb-3">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                <h3 className="font-slab text-lg font-bold text-secondary">
                  Owner Portal Credentials
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSecurityModal(false)}
                className="p-1.5 text-text-secondary hover:text-secondary cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {secFeedback && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold border ${
                  secFeedback.type === 'success'
                    ? 'bg-success-surface text-success border-success-border'
                    : 'bg-error-surface text-error border-error-border'
                }`}
              >
                {secFeedback.text}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-secondary mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={secUsername}
                  onChange={(e) => setSecUsername(e.target.value)}
                  className="input-vellum w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-secondary mb-1">
                  Current Password *
                </label>
                <input
                  type="password"
                  required
                  value={secCurrentPass}
                  onChange={(e) => setSecCurrentPass(e.target.value)}
                  className="input-vellum w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-secondary mb-1">
                  New Password (Optional)
                </label>
                <input
                  type="password"
                  value={secNewPass}
                  onChange={(e) => setSecNewPass(e.target.value)}
                  className="input-vellum w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-secondary mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={secConfirmPass}
                  onChange={(e) => setSecConfirmPass(e.target.value)}
                  className="input-vellum w-full px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSecurityModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-border cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                className="btn-enamel-red px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Save Credentials
              </button>
            </div>
          </form>
        </div>
      )}
      {/* ================================================================
          MODAL: ACCEPTED PAYMENT METHODS (CASH APP, ZELLE, VENMO, PAYPAL, CHIME)
         ================================================================ */}
      {showPaymentModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Accepted Payment Methods Setup"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSavingPayConfig(true);
              try {
                await onSavePaymentsConfig(payDraft);
                setShowPaymentModal(false);
              } finally {
                setSavingPayConfig(false);
              }
            }}
            className="card-chrome-enamel-featured rounded-2xl max-w-2xl w-full p-6 sm:p-7 space-y-5 my-auto shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-border/70 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                  Pay to Finalize Quote Setup
                </span>
                <h3 className="font-slab text-xl font-bold text-secondary flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-primary" /> Accepted Payment Apps
                </h3>
                <p className="text-xs text-text-secondary mt-0.5">
                  Configure your handles &amp; instructions for Cash App, Zelle, Venmo, PayPal,
                  and Chime Pay Anyone. Synced live to My Account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="p-1.5 text-text-secondary hover:text-secondary cursor-pointer"
                aria-label="Close payment setup modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#0F131B] border border-primary/40 flex flex-wrap items-center justify-between gap-3 text-xs text-on-secondary">
              <div>
                <p className="font-bold text-primary-light">Pay to Finalize Quote</p>
                <p className="text-chrome-light">
                  When enabled, clients submit payment via one of your enabled apps before their
                  quote is verified and slot locked.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer font-bold">
                <input
                  type="checkbox"
                  checked={payDraft.requirePaymentToFinalizeQuote}
                  onChange={(e) =>
                    setPayDraft((prev) => ({
                      ...prev,
                      requirePaymentToFinalizeQuote: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-[#C9A243]"
                />
                <span>Required to Finalize Quote</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1">
                Recipient Display Name
              </label>
              <input
                type="text"
                value={payDraft.recipientDisplayName}
                onChange={(e) =>
                  setPayDraft((prev) => ({ ...prev, recipientDisplayName: e.target.value }))
                }
                className="input-vellum w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {(['cashapp', 'zelle', 'venmo', 'paypal', 'chime'] as const).map((key) => {
                const entry = payDraft.methods[key];
                const placeholderHandle =
                  key === 'cashapp'
                    ? '$YourCashtag'
                    : key === 'zelle'
                      ? '407-864-0625 or email@example.com'
                      : key === 'venmo'
                        ? '@YourVenmoHandle'
                        : key === 'paypal'
                          ? 'YourPayPalMeName (from paypal.me/...)'
                          : '$YourChimeSign or 407-864-0625';

                return (
                  <div
                    key={key}
                    className={`p-4 rounded-xl border space-y-2.5 ${
                      entry.enabled
                        ? 'bg-surface border-primary/50'
                        : 'bg-surface-muted/60 border-border opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-slab font-bold text-sm text-secondary">
                        {entry.label}
                      </span>
                      <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={entry.enabled}
                          onChange={(e) =>
                            setPayDraft((prev) => ({
                              ...prev,
                              methods: {
                                ...prev.methods,
                                [key]: { ...prev.methods[key], enabled: e.target.checked },
                              },
                            }))
                          }
                          className="w-4 h-4 accent-[#C9A243]"
                        />
                        <span>{entry.enabled ? 'Enabled' : 'Disabled'}</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-text-secondary mb-1">
                          Handle / Phone / Email
                        </label>
                        <input
                          type="text"
                          value={entry.handle}
                          placeholder={placeholderHandle}
                          onChange={(e) =>
                            setPayDraft((prev) => ({
                              ...prev,
                              methods: {
                                ...prev.methods,
                                [key]: { ...prev.methods[key], handle: e.target.value },
                              },
                            }))
                          }
                          className="input-vellum w-full px-3 py-2 text-xs font-mono"
                        />
                      </div>

                      {(key === 'cashapp' || key === 'venmo' || key === 'paypal') && (
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-text-secondary mb-1">
                            Direct HTTPS Link Override (Optional)
                          </label>
                          <input
                            type="url"
                            value={entry.paymentUrl || ''}
                            placeholder="https://..."
                            onChange={(e) =>
                              setPayDraft((prev) => ({
                                ...prev,
                                methods: {
                                  ...prev.methods,
                                  [key]: { ...prev.methods[key], paymentUrl: e.target.value },
                                },
                              }))
                            }
                            className="input-vellum w-full px-3 py-2 text-xs font-mono"
                          />
                        </div>
                      )}

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold uppercase text-text-secondary mb-1">
                          Client Note / Instructions
                        </label>
                        <input
                          type="text"
                          value={entry.instructions || ''}
                          onChange={(e) =>
                            setPayDraft((prev) => ({
                              ...prev,
                              methods: {
                                ...prev.methods,
                                [key]: { ...prev.methods[key], instructions: e.target.value },
                              },
                            }))
                          }
                          className="input-vellum w-full px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border/70">
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-border cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingPayConfig}
                className="btn-enamel-red px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                {savingPayConfig ? 'Saving...' : 'Save Accepted Payment Methods'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
