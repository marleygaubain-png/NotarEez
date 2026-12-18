import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type AcceptedPaymentsConfig,
  type Booking,
  type CanonicalBookingStatus,
  type ClientUserProfile,
  type ContactInquiry,
  type DateSlotBlocks,
  type DirectThread,
  type EmailDeliveryLogEntry,
  type PaymentMethodId,
  type PayoutMethodId,
  type PayoutRequest,
  type PendingQuoteUpdate,
  type ReferralProfile,
  type ReferralRecord,
  type StatusHistoryEntry,
  type WeeklySchedule,
  DEFAULT_PAYMENT_CONFIG,
  DEFAULT_WEEKLY_SCHEDULE,
  PAYMENT_METHOD_LABELS,
  STATUS_META,
  isSlotLockedStatus,
  normalizeBookingStatus,
} from './types';
import {
  siteConfig,
  type BookingPrefill,
  type ClientReview,
  type CustomerNotification,
  type CustomerTabKey,
  type SavedSigningProfile,
  type ToastMessage,
} from './config/siteConfig';
import { applySiteThemeAndMetadata } from './config/themeEngine';
import {
  Header,
  type AccountSubTabIntent,
  type NavigateOptions,
} from './components/Header';
import { Footer } from './components/Footer';
import { HomeTab } from './components/HomeTab';
import { PackagesTab } from './components/PackagesTab';
import BookingWizard from './components/BookingWizard';
import { AppointmentsTab } from './components/AppointmentsTab';
import { ServiceAreaTab } from './components/ServiceAreaTab';
import { MeetNotaryTab } from './components/MeetNotaryTab';
import { FaqTab } from './components/FaqTab';
import { PrivacyPolicyPage } from './components/PrivacyPolicyPage';
import { TermsOfServicePage } from './components/TermsOfServicePage';
import { TestimonialsTab, type ReviewDraftInput } from './components/TestimonialsTab';
import ContactSection from './components/ContactSection';
import OwnerPortal, { type QuoteModalSubmission } from './components/OwnerPortal';
import OwnerLoginScreen from './components/OwnerLoginScreen';
import { IntroVideoOverlay } from './components/IntroVideoOverlay';
import LoanSigningQuoteModal from './components/LoanSigningQuoteModal';
import { IzzyChatbot } from './components/IzzyChatbot';
import {
  dispatchBookingEmail,
  dispatchDirectMessageEmail,
  dispatchInquiryEmail,
  type DispatchEmailResponse,
} from './services/emailDispatchService';
import {
  appendDirectMessageToThread,
  deriveDirectThreadId,
  doesThreadBelongToClient,
  ensureDirectThreadForCustomer,
  markDirectThreadReadInFirestore,
} from './services/directMessagingService';
import {
  ensureClientUserProfile,
  signOutClient,
} from './services/clientAuthService';
import {
  adjustClientCreditBalance,
  cancelReferralOnBookingCancel,
  fulfillReferralRewardOnCompletion,
  markPayoutRequestPaid,
  recordBookingReferralAndCredit,
  submitPayoutRequest,
} from './services/referralService';
import { sendWebsitePushNotification } from './utils/pushNotifications';
import { CheckCircle2, Info, X } from 'lucide-react';

// Import Firebase Auth & Firestore instance and methods
import { auth, db } from './lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

const RECENT_BOOKINGS_KEY = 'notareez_recent_booking_ids';
const SAVED_PROFILES_KEY = 'notareez_saved_signing_profiles';
const REVIEWS_CACHE_KEY = 'notareez_reviews';
const NOTIFS_CACHE_KEY = 'notareez_customer_notifications';
const DATE_BLOCKS_CACHE_KEY = 'notareez_date_slot_blocks';
const PAYMENTS_CONFIG_CACHE_KEY = 'notareez_payment_methods';
const REFERRAL_PROFILES_CACHE_KEY = 'notareez_referral_profiles';
const REFERRALS_CACHE_KEY = 'notareez_referrals';
const PAYOUT_REQUESTS_CACHE_KEY = 'notareez_payout_requests';
const DIRECT_THREADS_CACHE_KEY = 'notareez_direct_threads';

function mergePaymentConfig(
  raw?: Partial<AcceptedPaymentsConfig> | null
): AcceptedPaymentsConfig {
  const methods = raw?.methods;
  return {
    requirePaymentToFinalizeQuote:
      raw?.requirePaymentToFinalizeQuote ??
      DEFAULT_PAYMENT_CONFIG.requirePaymentToFinalizeQuote,
    recipientDisplayName:
      raw?.recipientDisplayName || DEFAULT_PAYMENT_CONFIG.recipientDisplayName,
    methods: {
      cashapp: { ...DEFAULT_PAYMENT_CONFIG.methods.cashapp, ...methods?.cashapp },
      zelle: { ...DEFAULT_PAYMENT_CONFIG.methods.zelle, ...methods?.zelle },
      venmo: { ...DEFAULT_PAYMENT_CONFIG.methods.venmo, ...methods?.venmo },
      paypal: { ...DEFAULT_PAYMENT_CONFIG.methods.paypal, ...methods?.paypal },
      chime: { ...DEFAULT_PAYMENT_CONFIG.methods.chime, ...methods?.chime },
    },
  };
}

const isOwnerHash = () => {
  if (typeof window === 'undefined') return false;
  const normalized = window.location.hash
    .toLowerCase()
    .replace(/^#\/?/, '')
    .split(/[/?#]/)[0];
  return normalized === 'owner';
};

const getLegalRouteTab = (): 'privacy' | 'terms' | null => {
  if (typeof window === 'undefined') return null;
  const cleanPath = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  if (cleanPath === '/privacy') return 'privacy';
  if (cleanPath === '/terms') return 'terms';
  const cleanHash = window.location.hash
    .toLowerCase()
    .replace(/^#\/?/, '')
    .split(/[/?#]/)[0];
  if (cleanHash === 'privacy') return 'privacy';
  if (cleanHash === 'terms') return 'terms';
  return null;
};

/** Recursively strips `undefined` keys so Firestore setDoc/updateDoc never rejects optional fields */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        cleaned[k] = stripUndefined(v);
      }
    }
    return cleaned as T;
  }
  return value;
}

export default function App() {
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSynced, setIsSynced] = useState<boolean>(false);

  const [bookings, setBookings] = useState<Booking[]>(() => {
    try {
      const stored = localStorage.getItem('notareez_bookings');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [inquiries, setInquiries] = useState<ContactInquiry[]>(() => {
    try {
      const stored = localStorage.getItem('notareez_inquiries');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [schedule, setSchedule] = useState<WeeklySchedule>(() => {
    try {
      const stored = localStorage.getItem('notareez_schedule');
      return stored ? JSON.parse(stored) : DEFAULT_WEEKLY_SCHEDULE;
    } catch {
      return DEFAULT_WEEKLY_SCHEDULE;
    }
  });

  const [dateSlotBlocks, setDateSlotBlocks] = useState<DateSlotBlocks>(() => {
    try {
      const stored = localStorage.getItem(DATE_BLOCKS_CACHE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  const [paymentsConfig, setPaymentsConfig] = useState<AcceptedPaymentsConfig>(() => {
    try {
      const stored = localStorage.getItem(PAYMENTS_CONFIG_CACHE_KEY);
      return stored ? mergePaymentConfig(JSON.parse(stored)) : DEFAULT_PAYMENT_CONFIG;
    } catch {
      return DEFAULT_PAYMENT_CONFIG;
    }
  });

  const [reviews, setReviews] = useState<ClientReview[]>(() => {
    try {
      const stored = localStorage.getItem(REVIEWS_CACHE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to seed reviews
    }
    return siteConfig.defaultReviews;
  });

  const [recentBookingIds, setRecentBookingIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(RECENT_BOOKINGS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [savedProfiles, setSavedProfiles] = useState<SavedSigningProfile[]>(() => {
    try {
      const stored = localStorage.getItem(SAVED_PROFILES_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [notifications, setNotifications] = useState<CustomerNotification[]>(() => {
    try {
      const stored = localStorage.getItem(NOTIFS_CACHE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [liveBanner, setLiveBanner] = useState<{
    bookingId: string;
    title: string;
    sub: string;
  } | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [activeTab, setActiveTab] = useState<CustomerTabKey>(
    () => getLegalRouteTab() || 'home'
  );
  const [accountSubTab, setAccountSubTab] = useState<AccountSubTabIntent>('appointments');
  const [bookingPrefill, setBookingPrefill] = useState<BookingPrefill | null>(null);
  const [highlightBookingId, setHighlightBookingId] = useState<string | null>(null);

  const [isOwnerRoute, setIsOwnerRoute] = useState<boolean>(() => isOwnerHash());
  const [isOwnerMode, setIsOwnerMode] = useState<boolean>(false);

  const [ownerUsername, setOwnerUsername] = useState<string>(() => {
    return localStorage.getItem('notareez_owner_username') || 'GMarieA';
  });
  const [ownerPassword, setOwnerPassword] = useState<string>(() => {
    return localStorage.getItem('notareez_owner_password') || '2406Talon';
  });

  // Authenticated client profile (created via inquiry/booking password setup or sign-in)
  const [currentClientUser, setCurrentClientUser] = useState<ClientUserProfile | null>(null);
  const [isLoanSigningModalOpen, setIsLoanSigningModalOpen] = useState(false);

  const [referralProfiles, setReferralProfiles] = useState<ReferralProfile[]>(() => {
    try {
      const stored = localStorage.getItem(REFERRAL_PROFILES_CACHE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [referrals, setReferrals] = useState<ReferralRecord[]>(() => {
    try {
      const stored = localStorage.getItem(REFERRALS_CACHE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [payoutRequests, setPayoutRequests] = useState<PayoutRequest[]>(() => {
    try {
      const stored = localStorage.getItem(PAYOUT_REQUESTS_CACHE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [directThreads, setDirectThreads] = useState<DirectThread[]>(() => {
    try {
      const stored = localStorage.getItem(DIRECT_THREADS_CACHE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const activeReferralProfile = useMemo(() => {
    if (!currentClientUser) return null;
    return referralProfiles.find((p) => p.uid === currentClientUser.uid) || null;
  }, [currentClientUser, referralProfiles]);

  const effectiveClientUser = useMemo<ClientUserProfile | null>(() => {
    if (!currentClientUser) return null;
    if (!activeReferralProfile) return currentClientUser;
    return {
      ...currentClientUser,
      referralCode: activeReferralProfile.referralCode || currentClientUser.referralCode,
      travelCreditBalance: activeReferralProfile.travelCreditBalance,
    };
  }, [currentClientUser, activeReferralProfile]);

  // Track previous booking, inquiry & direct thread snapshots to trigger live banners + push notifications
  const prevBookingsMapRef = useRef<Map<string, Booking>>(new Map());
  const prevInquiriesMapRef = useRef<Map<string, ContactInquiry>>(new Map());
  const prevDirectThreadsMapRef = useRef<Map<string, DirectThread>>(new Map());
  const recentBookingIdsRef = useRef<string[]>(recentBookingIds);
  recentBookingIdsRef.current = recentBookingIds;
  const currentClientUserRef = useRef<ClientUserProfile | null>(currentClientUser);
  currentClientUserRef.current = currentClientUser;
  const isOwnerModeRef = useRef<boolean>(isOwnerMode);
  isOwnerModeRef.current = isOwnerMode;

  const pushToast = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'success') => {
      const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      setToasts((prev) => [...prev, { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5500);
    },
    []
  );

  const notifyEmailResult = useCallback(
    (resp: DispatchEmailResponse, actionLabel: string) => {
      const firstStatus = resp.results[0]?.status;
      if (firstStatus === 'skipped_cooldown') {
        return;
      }
      if (resp.simulated) {
        pushToast(
          `${actionLabel} — Preview mode: email recorded as simulated_dev (configure RESEND_API_KEY in production).`,
          'info'
        );
      } else if (resp.ok) {
        pushToast(`${actionLabel} — Transactional email sent via Resend.`, 'success');
      } else {
        pushToast(
          `${actionLabel} — Saved, but email could not be sent (${resp.error || 'check Resend config'}).`,
          'info'
        );
      }
    },
    [pushToast]
  );

  const addNotification = useCallback(
    (notif: Omit<CustomerNotification, 'id' | 'timestamp' | 'unread'>) => {
      const entry: CustomerNotification = {
        ...notif,
        id: 'notif-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        timestamp: Date.now(),
        unread: true,
      };
      setNotifications((prev) => {
        const next = [entry, ...prev].slice(0, 20);
        try {
          localStorage.setItem(NOTIFS_CACHE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
    },
    []
  );

  // Subscribe to Firebase Authentication client session state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setCurrentClientUser(null);
        return;
      }
      try {
        const profile = await ensureClientUserProfile(firebaseUser);
        setCurrentClientUser(profile);
      } catch (err) {
        console.warn('Could not load client profile on auth change:', err);
      }
    });
    return () => unsub();
  }, []);

  // Apply dynamic white-label gold-obsidian CSS variables and document metadata
  useEffect(() => {
    applySiteThemeAndMetadata(isOwnerRoute);
    if (!isOwnerRoute) {
      if (activeTab === 'privacy') {
        document.title = `Privacy Policy | ${siteConfig.brand.fullName}`;
      } else if (activeTab === 'terms') {
        document.title = `Terms of Service | ${siteConfig.brand.fullName}`;
      }
    }
  }, [isOwnerRoute, activeTab]);

  // Listen for URL hash & query deep-links (/#owner, /?booking=BK-...#appointments, /#testimonials, /#book)
  useEffect(() => {
    const syncRouteFromUrl = () => {
      const onOwner = isOwnerHash();
      setIsOwnerRoute(onOwner);
      if (!onOwner) {
        setIsOwnerMode(false);
      } else {
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const deepBookingId = params.get('booking')?.trim();
      const rawHash = window.location.hash.toLowerCase().replace(/^#\/?/, '');
      const legalPathTab = getLegalRouteTab();

      if (deepBookingId) {
        setHighlightBookingId(deepBookingId);
        setAccountSubTab('appointments');
        setActiveTab('appointments');
        setRecentBookingIds((prev) => {
          if (prev.includes(deepBookingId)) return prev;
          const next = [deepBookingId, ...prev].slice(0, 20);
          try {
            localStorage.setItem(RECENT_BOOKINGS_KEY, JSON.stringify(next));
          } catch {
            // Ignore storage errors
          }
          return next;
        });
      } else if (legalPathTab) {
        setActiveTab(legalPathTab);
      } else if (rawHash === 'appointments') {
        setAccountSubTab('appointments');
        setActiveTab('appointments');
      } else if (rawHash === 'messages') {
        setAccountSubTab('messages');
        setActiveTab('appointments');
      } else if (rawHash === 'testimonials') {
        setActiveTab('testimonials');
      } else if (rawHash === 'book' || rawHash === 'book-now') {
        setActiveTab('book-now');
      } else if (window.location.pathname === '/' && !rawHash) {
        setActiveTab((prev) => (prev === 'privacy' || prev === 'terms' ? 'home' : prev));
      }
    };

    syncRouteFromUrl();
    window.addEventListener('hashchange', syncRouteFromUrl);
    window.addEventListener('popstate', syncRouteFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncRouteFromUrl);
      window.removeEventListener('popstate', syncRouteFromUrl);
    };
  }, []);

  // Push local-only bookings and inquiries to Firestore once on mount
  useEffect(() => {
    const syncLocalToCloud = async () => {
      try {
        const storedBookings = localStorage.getItem('notareez_bookings');
        if (storedBookings) {
          const list: Booking[] = JSON.parse(storedBookings);
          for (const b of list) {
            await setDoc(doc(db, 'bookings', b.id), stripUndefined(b), { merge: true });
          }
        }
        const storedInquiries = localStorage.getItem('notareez_inquiries');
        if (storedInquiries) {
          const list: ContactInquiry[] = JSON.parse(storedInquiries);
          for (const inq of list) {
            await setDoc(doc(db, 'inquiries', inq.id), stripUndefined(inq), { merge: true });
          }
        }
      } catch (err) {
        console.warn('Could not sync older offline records to cloud on mount:', err);
      }
    };
    syncLocalToCloud();
  }, []);

  // 1. Subscribe to Bookings real-time (with live client status, quote & chat notifications)
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'bookings'),
      (snapshot) => {
        const list: Booking[] = [];
        snapshot.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...docSnap.data() } as Booking);
        });
        list.sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );

        // Detect live status, quote, or owner message updates on this client's bookings
        if (prevBookingsMapRef.current.size > 0) {
          const authUser = currentClientUserRef.current;
          const authEmail = authUser?.email?.toLowerCase().trim();
          for (const b of list) {
            const belongsToClient =
              recentBookingIdsRef.current.includes(b.id) ||
              (authUser && (b.userId === authUser.uid || (authEmail && b.clientEmail.toLowerCase() === authEmail)));
            if (!belongsToClient) continue;
            const prev = prevBookingsMapRef.current.get(b.id);
            if (!prev) continue;

            const prevNorm = normalizeBookingStatus(prev.status);
            const nextNorm = normalizeBookingStatus(b.status);

            if (prevNorm !== nextNorm) {
              const meta = STATUS_META[nextNorm];
              const title = `${b.id}: ${meta.label}`;
              const sub =
                nextNorm === 'en_route' && b.etaNote
                  ? `ETA: ${b.etaNote} · ${b.date} ${b.timeSlot}`
                  : `${b.date} at ${b.timeSlot} · Total $${b.estimatedTotal.toFixed(2)}`;
              setLiveBanner({ bookingId: b.id, title, sub });
              addNotification({
                bookingId: b.id,
                title,
                message: sub,
                type: 'status',
              });
              sendWebsitePushNotification({
                title: `NotarEez · ${title}`,
                body: sub,
                tag: `booking-${b.id}-${nextNorm}`,
                onClick: () => {
                  setHighlightBookingId(b.id);
                  setAccountSubTab('appointments');
                  setActiveTab('appointments');
                },
              });
            } else if (prev.estimatedTotal !== b.estimatedTotal) {
              const title = `Updated Travel & Total Quote for ${b.id}`;
              const sub = `New Total: $${b.estimatedTotal.toFixed(2)} (Travel $${b.estimatedTravelFee.toFixed(2)})`;
              setLiveBanner({ bookingId: b.id, title, sub });
              addNotification({
                bookingId: b.id,
                title,
                message: sub,
                type: 'status',
              });
              sendWebsitePushNotification({
                title,
                body: sub,
                tag: `quote-${b.id}`,
                onClick: () => {
                  setHighlightBookingId(b.id);
                  setAccountSubTab('appointments');
                  setActiveTab('appointments');
                },
              });
            }
          }
        }

        // Notify owner in browser via website push when a new booking arrives
        if (prevBookingsMapRef.current.size > 0 && isOwnerModeRef.current) {
          for (const b of list) {
            const prev = prevBookingsMapRef.current.get(b.id);
            if (!prev) {
              sendWebsitePushNotification({
                title: `New Booking Request #${b.id}`,
                body: `${b.clientName} · ${b.date} at ${b.timeSlot} ($${b.estimatedTotal.toFixed(2)})`,
                tag: `owner-new-${b.id}`,
              });
            }
          }
        }

        const nextMap = new Map<string, Booking>();
        for (const b of list) nextMap.set(b.id, b);
        prevBookingsMapRef.current = nextMap;

        setBookings(list);
        localStorage.setItem('notareez_bookings', JSON.stringify(list));
        setIsSynced(true);
        setSyncError(null);
      },
      (error) => {
        console.error('Error syncing bookings from Firestore:', error);
        setSyncError(
          `Live database sync notice: ${error.message}. Offline backup active.`
        );
        setIsSynced(false);
      }
    );
    return () => unsubscribe();
  }, [addNotification]);

  // 2. Subscribe to Inquiries real-time (with website push alerts on new replies)
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'inquiries'),
      (snapshot) => {
        const list: ContactInquiry[] = [];
        snapshot.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...docSnap.data() } as ContactInquiry);
        });
        list.sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );

        if (prevInquiriesMapRef.current.size > 0 && isOwnerModeRef.current) {
          for (const inq of list) {
            const prev = prevInquiriesMapRef.current.get(inq.id);
            if (!prev) {
              sendWebsitePushNotification({
                title: `New Inquiry from ${inq.name}`,
                body: inq.message.slice(0, 110),
                tag: `owner-inq-${inq.id}`,
              });
            }
          }
        }

        const nextInqMap = new Map<string, ContactInquiry>();
        for (const i of list) nextInqMap.set(i.id, i);
        prevInquiriesMapRef.current = nextInqMap;

        setInquiries(list);
        localStorage.setItem('notareez_inquiries', JSON.stringify(list));
      },
      (error) => {
        console.error('Error syncing inquiries from Firestore:', error);
      }
    );
    return () => unsubscribe();
  }, []);

  // 2b. Subscribe to Persistent 1-on-1 Direct Messaging Threads real-time
  useEffect(() => {
    const q = query(
      collection(db, 'directThreads'),
      orderBy('updatedAt', 'desc'),
      limit(200)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: DirectThread[] = [];
        snapshot.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...docSnap.data() } as DirectThread);
        });
        list.sort(
          (a, b) =>
            new Date(b.lastMessageAt || b.updatedAt || b.createdAt || 0).getTime() -
            new Date(a.lastMessageAt || a.updatedAt || a.createdAt || 0).getTime()
        );

        if (prevDirectThreadsMapRef.current.size > 0) {
          const authUser = currentClientUserRef.current;
          for (const thread of list) {
            const prev = prevDirectThreadsMapRef.current.get(thread.id);
            if (
              authUser &&
              doesThreadBelongToClient(thread, authUser) &&
              (thread.unreadByClientCount || 0) > (prev?.unreadByClientCount || 0) &&
              thread.lastMessageSender === 'owner'
            ) {
              const title = 'New Message from Georgina';
              const sub =
                thread.lastMessagePreview || 'Open My Account -> Messages to read and reply.';
              setLiveBanner({ bookingId: 'MSG-' + thread.id, title, sub });
              addNotification({
                bookingId: 'MSG-' + thread.id,
                title,
                message: sub,
                type: 'message',
              });
              sendWebsitePushNotification({
                title,
                body: sub,
                tag: `direct-${thread.id}`,
                onClick: () => {
                  setAccountSubTab('messages');
                  setActiveTab('appointments');
                },
              });
            } else if (
              isOwnerModeRef.current &&
              (thread.unreadByOwnerCount || 0) > (prev?.unreadByOwnerCount || 0) &&
              thread.lastMessageSender === 'client'
            ) {
              sendWebsitePushNotification({
                title: `Direct Message from ${thread.customerName}`,
                body: thread.lastMessagePreview || 'Open Messages Inbox in Owner Portal',
                tag: `owner-direct-${thread.id}`,
              });
            }
          }
        }

        const nextMap = new Map<string, DirectThread>();
        for (const t of list) nextMap.set(t.id, t);
        prevDirectThreadsMapRef.current = nextMap;

        setDirectThreads(list);
        try {
          localStorage.setItem(DIRECT_THREADS_CACHE_KEY, JSON.stringify(list));
        } catch {
          // Ignore storage errors
        }
      },
      (error) => {
        console.warn('Error syncing directThreads from Firestore:', error);
      }
    );
    return () => unsubscribe();
  }, [addNotification]);

  // 3. Subscribe to Work Schedule real-time
  useEffect(() => {
    const docRef = doc(db, 'settings', 'schedule');
    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as WeeklySchedule;
          setSchedule(data);
          localStorage.setItem('notareez_schedule', JSON.stringify(data));
        } else {
          setDoc(docRef, DEFAULT_WEEKLY_SCHEDULE).catch((err) =>
            console.error('Error setting default schedule:', err)
          );
          setSchedule(DEFAULT_WEEKLY_SCHEDULE);
        }
      },
      (error) => {
        console.error('Error syncing schedule from Firestore:', error);
      }
    );
    return () => unsubscribe();
  }, []);

  // 3b. Subscribe to Per-Date Slot Blocks real-time
  useEffect(() => {
    const docRef = doc(db, 'settings', 'date_slot_blocks');
    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as DateSlotBlocks;
          setDateSlotBlocks(data);
          try {
            localStorage.setItem(DATE_BLOCKS_CACHE_KEY, JSON.stringify(data));
          } catch {
            // Ignore storage errors
          }
        } else {
          setDateSlotBlocks({});
        }
      },
      (error) => {
        console.warn('Error syncing date slot blocks from Firestore:', error);
      }
    );
    return () => unsubscribe();
  }, []);

  // 3c. Subscribe to Accepted Payment Methods real-time
  useEffect(() => {
    const docRef = doc(db, 'settings', 'payment_methods');
    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const merged = mergePaymentConfig(
            docSnap.data() as Partial<AcceptedPaymentsConfig>
          );
          setPaymentsConfig(merged);
          try {
            localStorage.setItem(PAYMENTS_CONFIG_CACHE_KEY, JSON.stringify(merged));
          } catch {
            // Ignore storage errors
          }
        } else {
          setDoc(docRef, stripUndefined(DEFAULT_PAYMENT_CONFIG)).catch((err) =>
            console.error('Error setting default payment methods:', err)
          );
          setPaymentsConfig(DEFAULT_PAYMENT_CONFIG);
        }
      },
      (error) => {
        console.warn('Error syncing payment methods from Firestore:', error);
      }
    );
    return () => unsubscribe();
  }, []);

  // 4. Subscribe to Owner Credentials real-time
  useEffect(() => {
    const docRef = doc(db, 'settings', 'owner_auth');
    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.username) {
            setOwnerUsername(data.username);
            localStorage.setItem('notareez_owner_username', data.username);
          }
          if (data.password) {
            setOwnerPassword(data.password);
            localStorage.setItem('notareez_owner_password', data.password);
          }
        } else {
          setDoc(docRef, { username: 'GMarieA', password: '2406Talon' }).catch((err) =>
            console.error('Error setting default owner auth:', err)
          );
        }
      },
      (error) => {
        console.error('Error syncing owner credentials from Firestore:', error);
      }
    );
    return () => unsubscribe();
  }, []);

  // 5. Subscribe to Client Reviews real-time (merged with verified seed reviews)
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'reviews'),
      (snapshot) => {
        const cloudReviews: ClientReview[] = [];
        snapshot.forEach((docSnap) => {
          cloudReviews.push({ id: docSnap.id, ...docSnap.data() } as ClientReview);
        });
        const mergedMap = new Map<string, ClientReview>();
        for (const seed of siteConfig.defaultReviews) {
          mergedMap.set(seed.id, seed);
        }
        for (const rev of cloudReviews) {
          mergedMap.set(rev.id, rev);
        }
        const merged = Array.from(mergedMap.values()).sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );
        setReviews(merged);
        try {
          localStorage.setItem(REVIEWS_CACHE_KEY, JSON.stringify(merged));
        } catch {
          // Ignore storage errors
        }
      },
      (error) => {
        console.warn('Could not sync reviews from Firestore (using local cache):', error);
      }
    );
    return () => unsubscribe();
  }, []);

  // 6. Subscribe to Referral Profiles, Referrals & Payout Requests real-time
  useEffect(() => {
    const unsubProfiles = onSnapshot(
      collection(db, 'referralProfiles'),
      (snapshot) => {
        const list: ReferralProfile[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as ReferralProfile);
        });
        setReferralProfiles(list);
        try {
          localStorage.setItem(REFERRAL_PROFILES_CACHE_KEY, JSON.stringify(list));
        } catch {
          // Ignore storage errors
        }
      },
      (err) => console.warn('Could not sync referralProfiles:', err)
    );

    const unsubReferrals = onSnapshot(
      collection(db, 'referrals'),
      (snapshot) => {
        const list: ReferralRecord[] = [];
        snapshot.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...docSnap.data() } as ReferralRecord);
        });
        list.sort(
          (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );
        setReferrals(list);
        try {
          localStorage.setItem(REFERRALS_CACHE_KEY, JSON.stringify(list));
        } catch {
          // Ignore storage errors
        }
      },
      (err) => console.warn('Could not sync referrals:', err)
    );

    const unsubPayouts = onSnapshot(
      collection(db, 'payoutRequests'),
      (snapshot) => {
        const list: PayoutRequest[] = [];
        snapshot.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...docSnap.data() } as PayoutRequest);
        });
        list.sort(
          (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );
        setPayoutRequests(list);
        try {
          localStorage.setItem(PAYOUT_REQUESTS_CACHE_KEY, JSON.stringify(list));
        } catch {
          // Ignore storage errors
        }
      },
      (err) => console.warn('Could not sync payoutRequests:', err)
    );

    return () => {
      unsubProfiles();
      unsubReferrals();
      unsubPayouts();
    };
  }, []);

  // Helper to append email delivery log entries to a booking in state + Firestore
  const appendEmailLogToBooking = useCallback(
    async (bookingId: string, existingLog: EmailDeliveryLogEntry[] | undefined, newEntries: EmailDeliveryLogEntry[]) => {
      if (!newEntries.length) return;
      const mergedLog = [...newEntries, ...(existingLog || [])].slice(0, 50);
      setBookings((prev) => {
        const next = prev.map((b) => (b.id === bookingId ? { ...b, emailLog: mergedLog } : b));
        localStorage.setItem('notareez_bookings', JSON.stringify(next));
        return next;
      });
      try {
        await updateDoc(doc(db, 'bookings', bookingId), {
          emailLog: stripUndefined(mergedLog),
        });
      } catch (err) {
        console.warn('Could not persist emailLog to Firestore:', err);
      }
    },
    []
  );

  // Owner Portal auth handlers (preserved verbatim)
  const handleOwnerLoginSuccess = () => {
    setIsOwnerMode(true);
  };

  const handleOwnerSignOut = () => {
    setIsOwnerMode(false);
  };

  const handleExitOwnerRoute = () => {
    setIsOwnerMode(false);
    setIsOwnerRoute(false);
    setActiveTab('home');
    if (window.location.hash) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCredentialsChange = async (newUsername: string, newPassword: string) => {
    setOwnerUsername(newUsername);
    setOwnerPassword(newPassword);
    localStorage.setItem('notareez_owner_username', newUsername);
    localStorage.setItem('notareez_owner_password', newPassword);
    try {
      await setDoc(doc(db, 'settings', 'owner_auth'), {
        username: newUsername,
        password: newPassword,
      });
    } catch (error) {
      console.error('Error updating owner credentials in Firestore:', error);
    }
  };

  const handleScheduleChange = async (updated: WeeklySchedule) => {
    setSchedule(updated);
    localStorage.setItem('notareez_schedule', JSON.stringify(updated));
    try {
      await setDoc(doc(db, 'settings', 'schedule'), updated);
      pushToast('Weekly work schedule updated', 'success');
    } catch (error) {
      console.error('Error updating schedule in Firestore:', error);
    }
  };

  const handleToggleDateSlotBlock = async (date: string, slot: string) => {
    const key = `${date}|${slot}`;
    const next: DateSlotBlocks = { ...dateSlotBlocks };
    if (next[key]) {
      delete next[key];
    } else {
      next[key] = true;
    }
    setDateSlotBlocks(next);
    try {
      localStorage.setItem(DATE_BLOCKS_CACHE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    try {
      await setDoc(doc(db, 'settings', 'date_slot_blocks'), next);
      pushToast(
        next[key] ? `Blocked ${date} at ${slot}` : `Unblocked ${date} at ${slot}`,
        'info'
      );
    } catch (error) {
      console.error('Error updating date slot blocks in Firestore:', error);
    }
  };

  const handleSavePaymentsConfig = async (updated: AcceptedPaymentsConfig) => {
    const cleaned = mergePaymentConfig(updated);
    setPaymentsConfig(cleaned);
    try {
      localStorage.setItem(PAYMENTS_CONFIG_CACHE_KEY, JSON.stringify(cleaned));
    } catch {
      // Ignore storage errors
    }
    try {
      await setDoc(doc(db, 'settings', 'payment_methods'), stripUndefined(cleaned));
      pushToast('Accepted payment methods saved & synced', 'success');
    } catch (error) {
      console.error('Error saving payment methods to Firestore:', error);
      pushToast('Saved locally; could not sync payment settings to cloud.', 'info');
    }
  };

  // Client creates a new booking
  const handleBookingCreated = async (newBooking: Booking) => {
    const updated = [newBooking, ...bookings];
    setBookings(updated);
    localStorage.setItem('notareez_bookings', JSON.stringify(updated));

    const updatedRecent = [
      newBooking.id,
      ...recentBookingIds.filter((id) => id !== newBooking.id),
    ].slice(0, 20);
    setRecentBookingIds(updatedRecent);
    try {
      localStorage.setItem(RECENT_BOOKINGS_KEY, JSON.stringify(updatedRecent));
    } catch {
      // Ignore storage errors
    }

    addNotification({
      bookingId: newBooking.id,
      title: `Booking Request Received (${newBooking.id})`,
      message: `${newBooking.date} at ${newBooking.timeSlot} · Est. Total $${newBooking.estimatedTotal.toFixed(2)} (Pending Review).`,
      type: 'booking',
    });
    setLiveBanner({
      bookingId: newBooking.id,
      title: `Booking Request ${newBooking.id} Sent`,
      sub: `${newBooking.date} at ${newBooking.timeSlot} · Track live status in My Account`,
    });
    pushToast(`Booking request ${newBooking.id} submitted!`, 'success');

    try {
      await setDoc(doc(db, 'bookings', newBooking.id), stripUndefined(newBooking));
    } catch (error) {
      console.error('Error creating booking in Firestore:', error);
    }

    // Record pending referral & deduct any applied client travel credit
    void recordBookingReferralAndCredit(newBooking);

    // Ensure the customer's standalone 1-on-1 Direct Messaging thread exists
    void ensureDirectThreadForCustomer({
      uid: newBooking.userId,
      name: newBooking.clientName,
      email: newBooking.clientEmail,
      phone: newBooking.clientPhone,
    })
      .then((ensured) => {
        setDirectThreads((prev) => {
          const exists = prev.some((t) => t.id === ensured.id);
          const next = exists
            ? prev.map((t) => (t.id === ensured.id ? ensured : t))
            : [ensured, ...prev];
          try {
            localStorage.setItem(DIRECT_THREADS_CACHE_KEY, JSON.stringify(next));
          } catch {
            // Ignore storage errors
          }
          return next;
        });
      })
      .catch(() => {});

    // Dispatch Resend booking_created emails (client confirmation + Georgina dispatch alert)
    const emailResp = await dispatchBookingEmail({
      event: 'booking_created',
      booking: newBooking,
    });
    await appendEmailLogToBooking(newBooking.id, newBooking.emailLog, emailResp.results);
  };

  // Client creates a new contact / after-hours inquiry
  const handleInquiryCreated = async (newInquiry: ContactInquiry) => {
    const updated = [newInquiry, ...inquiries];
    setInquiries(updated);
    localStorage.setItem('notareez_inquiries', JSON.stringify(updated));

    addNotification({
      bookingId: newInquiry.id,
      title: `Inquiry Received (${newInquiry.id})`,
      message: 'Georgina Aubain received your request and will reply shortly.',
      type: 'inquiry',
    });
    pushToast('Inquiry sent to Georgina Aubain!', 'info');

    try {
      await setDoc(doc(db, 'inquiries', newInquiry.id), stripUndefined(newInquiry));
    } catch (error) {
      console.error('Error creating inquiry in Firestore:', error);
    }

    // Seed the persistent 1-on-1 direct messaging thread so inquiry context stays visible even if converted/resolved
    const inquiryTag =
      newInquiry.inquiryType === 'loan_signing_quote'
        ? 'Loan Signing Quote'
        : 'Inquiry';
    void appendDirectMessageToThread({
      thread: {
        uid: newInquiry.userId,
        name: newInquiry.name,
        email: newInquiry.email,
        phone: newInquiry.phone,
      },
      text: `[${inquiryTag} #${newInquiry.id}] ${newInquiry.message}`,
      senderRole: 'client',
      senderName: newInquiry.name,
    })
      .then((updatedThread) => {
        setDirectThreads((prev) => {
          const exists = prev.some((t) => t.id === updatedThread.id);
          const next = exists
            ? prev.map((t) => (t.id === updatedThread.id ? updatedThread : t))
            : [updatedThread, ...prev];
          try {
            localStorage.setItem(DIRECT_THREADS_CACHE_KEY, JSON.stringify(next));
          } catch {
            // Ignore storage errors
          }
          return next;
        });
      })
      .catch(() => {});

    await dispatchInquiryEmail(newInquiry);
  };

  // Centralized 7-stage lifecycle transition + Resend dispatch
  const transitionBookingStatus = useCallback(
    async (
      booking: Booking,
      nextStatus: CanonicalBookingStatus,
      actor: 'owner' | 'client',
      options?: { etaNote?: string; note?: string; cancelReason?: string }
    ) => {
      const nowIso = new Date().toISOString();
      const nextSlotLocked = isSlotLockedStatus(nextStatus);
      const historyEntry: StatusHistoryEntry = {
        status: nextStatus,
        label: STATUS_META[nextStatus].label,
        timestamp: nowIso,
        actor,
        note: options?.note || options?.etaNote || options?.cancelReason,
      };
      const nextHistory = [...(booking.statusHistory || []), historyEntry];

      const updatedBooking: Booking = {
        ...booking,
        status: nextStatus,
        slotLocked: nextSlotLocked,
        etaNote:
          nextStatus === 'en_route'
            ? options?.etaNote || booking.etaNote || 'On the way now!'
            : booking.etaNote,
        pendingQuote:
          nextStatus === 'accepted' && booking.pendingQuote
            ? { ...booking.pendingQuote, status: 'approved', respondedAt: nowIso }
            : booking.pendingQuote,
        statusHistory: nextHistory,
      };

      setBookings((prev) => {
        const next = prev.map((b) => (b.id === booking.id ? updatedBooking : b));
        localStorage.setItem('notareez_bookings', JSON.stringify(next));
        return next;
      });

      try {
        await updateDoc(
          doc(db, 'bookings', booking.id),
          stripUndefined({
            status: updatedBooking.status,
            slotLocked: updatedBooking.slotLocked,
            etaNote: updatedBooking.etaNote,
            pendingQuote: updatedBooking.pendingQuote ?? null,
            statusHistory: updatedBooking.statusHistory,
          })
        );
      } catch (error) {
        console.error('Error transitioning booking status in Firestore:', error);
      }

      // Trigger corresponding Resend lifecycle email
      if (
        nextStatus === 'accepted' ||
        nextStatus === 'en_route' ||
        nextStatus === 'arrived' ||
        nextStatus === 'completed' ||
        nextStatus === 'cancelled'
      ) {
        const emailResp = await dispatchBookingEmail({
          event: nextStatus,
          booking: updatedBooking,
          etaNote: updatedBooking.etaNote,
          cancelReason: options?.cancelReason,
          cancelledBy: nextStatus === 'cancelled' ? actor : undefined,
        });
        await appendEmailLogToBooking(
          booking.id,
          updatedBooking.emailLog,
          emailResp.results
        );
        if (actor === 'owner') {
          notifyEmailResult(emailResp, STATUS_META[nextStatus].shortLabel);
        } else {
          pushToast(`Appointment #${booking.id} cancelled and slot released.`, 'info');
        }
      }

      // Referral Program fulfillment / cancellation sync
      if (
        nextStatus === 'completed' &&
        !booking.referralRewardFulfilled &&
        booking.referralCodeUsed
      ) {
        const credited = await fulfillReferralRewardOnCompletion(updatedBooking);
        if (credited) {
          setBookings((prev) => {
            const next = prev.map((b) =>
              b.id === updatedBooking.id ? { ...b, referralRewardFulfilled: true } : b
            );
            localStorage.setItem('notareez_bookings', JSON.stringify(next));
            return next;
          });
          pushToast(
            `+$10.00 Travel Credit rewarded to referrer ${
              updatedBooking.referrerName || updatedBooking.referralCodeUsed
            }!`,
            'success'
          );
        }
      } else if (nextStatus === 'cancelled') {
        void cancelReferralOnBookingCancel(updatedBooking);
      }
    },
    [appendEmailLogToBooking, notifyEmailResult, pushToast]
  );

  // Owner updates quote on existing booking (Send for Approval OR Owner Override Force Confirm)
  const handleSendUpdatedQuote = async (
    booking: Booking,
    quote: QuoteModalSubmission,
    mode: 'quote_sent' | 'accepted'
  ) => {
    const nowIso = new Date().toISOString();
    const isOverride = mode === 'accepted';
    const pendingQuote: PendingQuoteUpdate = {
      serviceId: quote.serviceId,
      quantity: quote.quantity,
      notaryFee: quote.notaryFee,
      travelFee: quote.travelFee,
      total: quote.total,
      date: quote.date,
      timeSlot: quote.timeSlot,
      note: quote.note,
      sentAt: nowIso,
      status: isOverride ? 'approved' : 'pending',
      respondedAt: isOverride ? nowIso : undefined,
    };

    const historyEntry: StatusHistoryEntry = {
      status: mode,
      label: STATUS_META[mode].label,
      timestamp: nowIso,
      actor: 'owner',
      note: isOverride
        ? `Owner Override: Confirmed & locked ${quote.date} ${quote.timeSlot} ($${quote.total.toFixed(2)})`
        : `Updated quote sent: $${quote.total.toFixed(2)} ($${quote.notaryFee} stat + $${quote.travelFee} travel)`,
    };

    const updatedBooking: Booking = {
      ...booking,
      serviceId: quote.serviceId,
      quantity: quote.quantity,
      estimatedNotaryFee: quote.notaryFee,
      estimatedTravelFee: quote.travelFee,
      estimatedTotal: quote.total,
      date: quote.date,
      timeSlot: quote.timeSlot,
      customAddress: quote.customAddress,
      status: mode,
      slotLocked: isOverride,
      pendingQuote,
      statusHistory: [...(booking.statusHistory || []), historyEntry],
    };

    setBookings((prev) => {
      const next = prev.map((b) => (b.id === booking.id ? updatedBooking : b));
      localStorage.setItem('notareez_bookings', JSON.stringify(next));
      return next;
    });

    try {
      await updateDoc(
        doc(db, 'bookings', booking.id),
        stripUndefined({
          serviceId: updatedBooking.serviceId,
          quantity: updatedBooking.quantity,
          estimatedNotaryFee: updatedBooking.estimatedNotaryFee,
          estimatedTravelFee: updatedBooking.estimatedTravelFee,
          estimatedTotal: updatedBooking.estimatedTotal,
          date: updatedBooking.date,
          timeSlot: updatedBooking.timeSlot,
          customAddress: updatedBooking.customAddress,
          status: updatedBooking.status,
          slotLocked: updatedBooking.slotLocked,
          pendingQuote: updatedBooking.pendingQuote,
          statusHistory: updatedBooking.statusHistory,
        })
      );
    } catch (error) {
      console.error('Error saving quote update in Firestore:', error);
    }

    const emailResp = await dispatchBookingEmail({
      event: isOverride ? 'accepted' : 'quote_updated',
      booking: updatedBooking,
      quoteNote: quote.note,
    });
    await appendEmailLogToBooking(booking.id, updatedBooking.emailLog, emailResp.results);
    notifyEmailResult(
      emailResp,
      isOverride ? 'Slot Locked & Confirmed' : 'Updated Quote Sent'
    );
  };

  // Owner converts ContactInquiry into a formal Booking (Send Quote OR Force Confirm & Lock)
  const handleConvertInquiryToBooking = async (
    inquiry: ContactInquiry,
    quote: QuoteModalSubmission,
    mode: 'quote_sent' | 'accepted'
  ) => {
    const nowIso = new Date().toISOString();
    const isOverride = mode === 'accepted';
    const newId = 'BK-' + Math.floor(100000 + Math.random() * 900000);

    const pendingQuote: PendingQuoteUpdate = {
      serviceId: quote.serviceId,
      quantity: quote.quantity,
      notaryFee: quote.notaryFee,
      travelFee: quote.travelFee,
      total: quote.total,
      date: quote.date,
      timeSlot: quote.timeSlot,
      note: quote.note,
      sentAt: nowIso,
      status: isOverride ? 'approved' : 'pending',
      respondedAt: isOverride ? nowIso : undefined,
    };

    const newBooking: Booking = {
      id: newId,
      userId: inquiry.userId,
      clientName: inquiry.name,
      clientEmail: inquiry.email,
      clientPhone: inquiry.phone || 'Not provided',
      serviceId: quote.serviceId,
      quantity: quote.quantity,
      locationType: 'home',
      customAddress: quote.customAddress,
      distanceBracketId: 'custom_quote',
      date: quote.date,
      timeSlot: quote.timeSlot,
      additionalNotes: inquiry.message,
      estimatedNotaryFee: quote.notaryFee,
      estimatedTravelFee: quote.travelFee,
      estimatedTotal: quote.total,
      status: mode,
      slotLocked: isOverride,
      pendingQuote,
      statusHistory: [
        {
          status: mode,
          label: STATUS_META[mode].label,
          timestamp: nowIso,
          actor: 'owner',
          note: isOverride
            ? `Converted inquiry ${inquiry.id} & locked slot via Owner Override`
            : `Converted inquiry ${inquiry.id} & sent travel quote ($${quote.total.toFixed(2)})`,
        },
      ],
      emailLog: [],
      unreadByOwnerCount: 0,
      unreadByClientCount: 0,
      createdAt: nowIso,
    };

    setBookings((prev) => {
      const next = [newBooking, ...prev];
      localStorage.setItem('notareez_bookings', JSON.stringify(next));
      return next;
    });
    setInquiries((prev) => {
      const next = prev.filter((i) => i.id !== inquiry.id);
      localStorage.setItem('notareez_inquiries', JSON.stringify(next));
      return next;
    });

    try {
      await setDoc(doc(db, 'bookings', newBooking.id), stripUndefined(newBooking));
      await deleteDoc(doc(db, 'inquiries', inquiry.id));
    } catch (error) {
      console.error('Error converting inquiry to booking in Firestore:', error);
    }

    const emailResp = await dispatchBookingEmail({
      event: isOverride ? 'accepted' : 'quote_updated',
      booking: newBooking,
      quoteNote: quote.note,
    });
    await appendEmailLogToBooking(newBooking.id, newBooking.emailLog, emailResp.results);
    notifyEmailResult(
      emailResp,
      isOverride ? `Inquiry Converted & Slot Locked (#${newId})` : `Quote Sent (#${newId})`
    );
  };

  // Persistent 1-on-1 Direct Messaging sender & read markers (Customer <-> Georgina)
  const handleSendDirectMessage = useCallback(
    async (
      thread: DirectThread,
      text: string,
      senderRole: 'owner' | 'client',
      senderName: string
    ) => {
      const updatedThread = await appendDirectMessageToThread({
        thread: {
          id: thread.id,
          uid: thread.customerUid,
          name: thread.customerName,
          email: thread.customerEmail,
          phone: thread.customerPhone,
          unreadByOwnerCount: thread.unreadByOwnerCount,
          unreadByClientCount: thread.unreadByClientCount,
          messageCount: thread.messageCount,
        },
        text,
        senderRole,
        senderName,
      });

      setDirectThreads((prev) => {
        const exists = prev.some((t) => t.id === updatedThread.id);
        const next = exists
          ? prev.map((t) => (t.id === updatedThread.id ? updatedThread : t))
          : [updatedThread, ...prev];
        next.sort(
          (a, b) =>
            new Date(b.lastMessageAt || b.updatedAt || b.createdAt || 0).getTime() -
            new Date(a.lastMessageAt || a.updatedAt || a.createdAt || 0).getTime()
        );
        try {
          localStorage.setItem(DIRECT_THREADS_CACHE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });

      const emailResp = await dispatchDirectMessageEmail({
        threadId: updatedThread.id,
        customerName: updatedThread.customerName,
        customerEmail: updatedThread.customerEmail,
        customerPhone: updatedThread.customerPhone,
        chat: { senderRole, senderName, text: text.trim() },
      });
      if (senderRole === 'owner' && emailResp.results[0]?.status !== 'skipped_cooldown') {
        notifyEmailResult(emailResp, 'Direct Message Sent');
      }
    },
    [notifyEmailResult]
  );

  const handleMarkDirectThreadRead = useCallback(
    async (thread: DirectThread, viewerRole: 'owner' | 'client') => {
      const currentUnread =
        viewerRole === 'owner' ? thread.unreadByOwnerCount : thread.unreadByClientCount;
      if (!currentUnread || currentUnread <= 0) return;

      const patch =
        viewerRole === 'owner'
          ? { unreadByOwnerCount: 0 }
          : { unreadByClientCount: 0 };

      setDirectThreads((prev) => {
        const next = prev.map((t) => (t.id === thread.id ? { ...t, ...patch } : t));
        try {
          localStorage.setItem(DIRECT_THREADS_CACHE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });

      await markDirectThreadReadInFirestore(thread, viewerRole);
    },
    []
  );

  const handleClientSignOut = async () => {
    await signOutClient();
    setCurrentClientUser(null);
    pushToast('Signed out of client portal', 'info');
  };

  // Client approves a quote from AppointmentsTab -> locks slot & emails confirmation
  const handleClientApproveQuote = async (booking: Booking) => {
    const pq = booking.pendingQuote;
    const mergedBooking: Booking = pq
      ? {
          ...booking,
          serviceId: pq.serviceId,
          quantity: pq.quantity,
          estimatedNotaryFee: pq.notaryFee,
          estimatedTravelFee: pq.travelFee,
          estimatedTotal: pq.total,
          date: pq.date,
          timeSlot: pq.timeSlot,
        }
      : booking;

    if (pq) {
      try {
        await updateDoc(
          doc(db, 'bookings', booking.id),
          stripUndefined({
            serviceId: mergedBooking.serviceId,
            quantity: mergedBooking.quantity,
            estimatedNotaryFee: mergedBooking.estimatedNotaryFee,
            estimatedTravelFee: mergedBooking.estimatedTravelFee,
            estimatedTotal: mergedBooking.estimatedTotal,
            date: mergedBooking.date,
            timeSlot: mergedBooking.timeSlot,
          })
        );
      } catch (err) {
        console.error('Error applying approved quote details:', err);
      }
    }

    await transitionBookingStatus(mergedBooking, 'accepted', 'client', {
      note: `Client approved quote ($${mergedBooking.estimatedTotal.toFixed(2)}) & locked hourly slot`,
    });
    pushToast(`Quote approved! Your ${mergedBooking.date} ${mergedBooking.timeSlot} slot is locked.`, 'success');
  };

  // Client declines a quote from AppointmentsTab -> returns to pending_review & alerts Georgina
  const handleClientDeclineQuote = async (booking: Booking) => {
    const nowIso = new Date().toISOString();
    const declinedQuote = booking.pendingQuote
      ? { ...booking.pendingQuote, status: 'declined' as const, respondedAt: nowIso }
      : null;

    const historyEntry: StatusHistoryEntry = {
      status: 'pending_review',
      label: 'Quote Declined — Adjustment Requested',
      timestamp: nowIso,
      actor: 'client',
      note: 'Client requested an adjustment to the travel quote',
    };

    const updatedBooking: Booking = {
      ...booking,
      status: 'pending_review',
      slotLocked: false,
      pendingQuote: declinedQuote,
      statusHistory: [...(booking.statusHistory || []), historyEntry],
    };

    setBookings((prev) => {
      const next = prev.map((b) => (b.id === booking.id ? updatedBooking : b));
      localStorage.setItem('notareez_bookings', JSON.stringify(next));
      return next;
    });

    try {
      await updateDoc(
        doc(db, 'bookings', booking.id),
        stripUndefined({
          status: 'pending_review',
          slotLocked: false,
          pendingQuote: declinedQuote,
          statusHistory: updatedBooking.statusHistory,
        })
      );
    } catch (error) {
      console.error('Error declining quote in Firestore:', error);
    }

    const threadId = deriveDirectThreadId({
      email: booking.clientEmail,
      uid: booking.userId,
    });
    const existingThread = directThreads.find(
      (t) =>
        t.id === threadId ||
        t.customerEmail.toLowerCase() === booking.clientEmail.toLowerCase()
    );
    const targetThread: DirectThread = existingThread || {
      id: threadId,
      customerUid: booking.userId,
      customerName: booking.clientName,
      customerEmail: booking.clientEmail,
      customerPhone: booking.clientPhone,
      createdAt: nowIso,
      updatedAt: nowIso,
      unreadByOwnerCount: 0,
      unreadByClientCount: 0,
      messageCount: 0,
    };

    await handleSendDirectMessage(
      targetThread,
      `Regarding Booking #${booking.id}: I declined the updated quote and would like to discuss adjusting the details or time.`,
      'client',
      booking.clientName
    );
    pushToast('Adjustment request sent to Georgina. Open Messages anytime to continue chatting.', 'info');
  };

  const handleResendReceiptEmail = async (booking: Booking) => {
    const emailResp = await dispatchBookingEmail({
      event: 'completed',
      booking,
    });
    await appendEmailLogToBooking(booking.id, booking.emailLog, emailResp.results);
    notifyEmailResult(emailResp, 'Florida Itemized Receipt');
  };

  // Client submits Cash App / Zelle / Venmo / PayPal / Chime payment notice to finalize quote
  const handleClientSubmitPaymentProof = async (
    booking: Booking,
    method: Exclude<PaymentMethodId, 'in_person'>,
    reference?: string
  ) => {
    const nowIso = new Date().toISOString();
    const methodLabel = PAYMENT_METHOD_LABELS[method];
    const normStatus = normalizeBookingStatus(booking.status);
    const pq = booking.pendingQuote;

    const historyEntry: StatusHistoryEntry = {
      status: normStatus,
      label:
        normStatus === 'quote_sent'
          ? 'Quote Accepted — Payment Verification Pending'
          : 'Payment Submitted — Verification Pending',
      timestamp: nowIso,
      actor: 'client',
      note: `Client submitted $${(pq?.total ?? booking.estimatedTotal).toFixed(2)} via ${methodLabel}${
        reference ? ` (Ref: ${reference})` : ''
      }`,
    };

    const updatedPendingQuote = pq
      ? { ...pq, status: 'approved' as const, respondedAt: nowIso }
      : booking.pendingQuote;

    const updatedBooking: Booking = {
      ...booking,
      paymentStatus: 'submitted_verification',
      paymentMethod: method,
      paymentReference: reference || undefined,
      paymentSubmittedAt: nowIso,
      pendingQuote: updatedPendingQuote,
      statusHistory: [...(booking.statusHistory || []), historyEntry],
    };

    setBookings((prev) => {
      const next = prev.map((b) => (b.id === booking.id ? updatedBooking : b));
      localStorage.setItem('notareez_bookings', JSON.stringify(next));
      return next;
    });

    try {
      await updateDoc(
        doc(db, 'bookings', booking.id),
        stripUndefined({
          paymentStatus: updatedBooking.paymentStatus,
          paymentMethod: updatedBooking.paymentMethod,
          paymentReference: updatedBooking.paymentReference ?? null,
          paymentSubmittedAt: updatedBooking.paymentSubmittedAt,
          pendingQuote: updatedBooking.pendingQuote ?? null,
          statusHistory: updatedBooking.statusHistory,
        })
      );
    } catch (error) {
      console.error('Error recording client payment notice in Firestore:', error);
    }

    const emailResp = await dispatchBookingEmail({
      event: 'payment_submitted',
      booking: updatedBooking,
    });
    await appendEmailLogToBooking(booking.id, updatedBooking.emailLog, emailResp.results);
    pushToast(
      `Payment notice (${methodLabel}) sent to Georgina for quick verification!`,
      'success'
    );
  };

  // Owner verifies client payment -> marks Paid, locks slot & emails confirmation
  const handleVerifyPaymentAndLock = async (booking: Booking, note?: string) => {
    const nowIso = new Date().toISOString();
    const pq = booking.pendingQuote;
    const methodLabel = booking.paymentMethod
      ? PAYMENT_METHOD_LABELS[booking.paymentMethod]
      : 'Online Payment';

    const mergedBooking: Booking = pq
      ? {
          ...booking,
          serviceId: pq.serviceId,
          quantity: pq.quantity,
          estimatedNotaryFee: pq.notaryFee,
          estimatedTravelFee: pq.travelFee,
          estimatedTotal: pq.total,
          date: pq.date,
          timeSlot: pq.timeSlot,
          pendingQuote: { ...pq, status: 'approved', respondedAt: nowIso },
        }
      : booking;

    const historyEntry: StatusHistoryEntry = {
      status: 'accepted',
      label: STATUS_META.accepted.label,
      timestamp: nowIso,
      actor: 'owner',
      note:
        note ||
        `Payment verified ($${mergedBooking.estimatedTotal.toFixed(2)} via ${methodLabel}) & hourly slot locked`,
    };

    const updatedBooking: Booking = {
      ...mergedBooking,
      status: 'accepted',
      slotLocked: true,
      paymentStatus: 'paid',
      paidAt: nowIso,
      paidAmount: mergedBooking.estimatedTotal,
      statusHistory: [...(booking.statusHistory || []), historyEntry],
    };

    setBookings((prev) => {
      const next = prev.map((b) => (b.id === booking.id ? updatedBooking : b));
      localStorage.setItem('notareez_bookings', JSON.stringify(next));
      return next;
    });

    try {
      await updateDoc(
        doc(db, 'bookings', booking.id),
        stripUndefined({
          serviceId: updatedBooking.serviceId,
          quantity: updatedBooking.quantity,
          estimatedNotaryFee: updatedBooking.estimatedNotaryFee,
          estimatedTravelFee: updatedBooking.estimatedTravelFee,
          estimatedTotal: updatedBooking.estimatedTotal,
          date: updatedBooking.date,
          timeSlot: updatedBooking.timeSlot,
          status: updatedBooking.status,
          slotLocked: updatedBooking.slotLocked,
          pendingQuote: updatedBooking.pendingQuote ?? null,
          paymentStatus: updatedBooking.paymentStatus,
          paidAt: updatedBooking.paidAt,
          paidAmount: updatedBooking.paidAmount,
          statusHistory: updatedBooking.statusHistory,
        })
      );
    } catch (error) {
      console.error('Error verifying payment & locking slot in Firestore:', error);
    }

    const emailResp = await dispatchBookingEmail({
      event: 'payment_confirmed',
      booking: updatedBooking,
    });
    await appendEmailLogToBooking(booking.id, updatedBooking.emailLog, emailResp.results);
    notifyEmailResult(emailResp, `Payment Verified & Slot Locked (#${booking.id})`);
  };

  // Owner quick-marks an active booking as Paid (e.g., Zelle/Cash App/In Person)
  const handleMarkBookingPaid = async (
    booking: Booking,
    method: PaymentMethodId,
    reference?: string
  ) => {
    const nowIso = new Date().toISOString();
    const normStatus = normalizeBookingStatus(booking.status);
    const methodLabel = PAYMENT_METHOD_LABELS[method];
    const nextReference = reference ?? booking.paymentReference;

    const historyEntry: StatusHistoryEntry = {
      status: normStatus,
      label: `Marked Paid (${methodLabel})`,
      timestamp: nowIso,
      actor: 'owner',
      note: `Marked Paid $${booking.estimatedTotal.toFixed(2)} via ${methodLabel}${
        nextReference ? ` (Ref: ${nextReference})` : ''
      }`,
    };

    const updatedBooking: Booking = {
      ...booking,
      paymentStatus: 'paid',
      paymentMethod: method,
      paymentReference: nextReference,
      paidAt: nowIso,
      paidAmount: booking.estimatedTotal,
      statusHistory: [...(booking.statusHistory || []), historyEntry],
    };

    setBookings((prev) => {
      const next = prev.map((b) => (b.id === booking.id ? updatedBooking : b));
      localStorage.setItem('notareez_bookings', JSON.stringify(next));
      return next;
    });

    try {
      await updateDoc(
        doc(db, 'bookings', booking.id),
        stripUndefined({
          paymentStatus: updatedBooking.paymentStatus,
          paymentMethod: updatedBooking.paymentMethod,
          paymentReference: updatedBooking.paymentReference ?? null,
          paidAt: updatedBooking.paidAt,
          paidAmount: updatedBooking.paidAmount,
          statusHistory: updatedBooking.statusHistory,
        })
      );
    } catch (error) {
      console.error('Error marking booking paid in Firestore:', error);
    }

    const emailResp = await dispatchBookingEmail({
      event: 'payment_confirmed',
      booking: updatedBooking,
    });
    await appendEmailLogToBooking(booking.id, updatedBooking.emailLog, emailResp.results);
    notifyEmailResult(emailResp, `Marked Paid via ${methodLabel}`);
  };

  const handleDeleteBooking = async (bookingId: string) => {
    const updated = bookings.filter((b) => b.id !== bookingId);
    setBookings(updated);
    localStorage.setItem('notareez_bookings', JSON.stringify(updated));
    try {
      await deleteDoc(doc(db, 'bookings', bookingId));
      pushToast(`Deleted booking #${bookingId}`, 'info');
    } catch (error) {
      console.error('Error deleting booking from Firestore:', error);
    }
  };

  const handleDeleteInquiry = async (inquiryId: string) => {
    const updated = inquiries.filter((i) => i.id !== inquiryId);
    setInquiries(updated);
    localStorage.setItem('notareez_inquiries', JSON.stringify(updated));
    try {
      await deleteDoc(doc(db, 'inquiries', inquiryId));
      pushToast(`Deleted inquiry ${inquiryId}`, 'info');
    } catch (error) {
      console.error('Error deleting inquiry from Firestore:', error);
    }
  };

  // Client Review submission (Firestore + immediate local state)
  const handleSubmitReview = async (input: ReviewDraftInput) => {
    const newReview: ClientReview = {
      id: 'REV-' + Date.now().toString(36).toUpperCase(),
      name: input.name,
      city: input.city,
      serviceType: input.serviceType,
      rating: input.rating,
      comment: input.comment,
      createdAt: new Date().toISOString(),
      verified: false,
    };
    const next = [newReview, ...reviews];
    setReviews(next);
    try {
      localStorage.setItem(REVIEWS_CACHE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    pushToast('Thank you for sharing your review!', 'success');
    try {
      await setDoc(doc(db, 'reviews', newReview.id), newReview);
    } catch (error) {
      console.warn('Review saved locally; Firestore write skipped:', error);
    }
  };

  // Saved Signing Details handlers
  const handleSaveProfile = (profile: SavedSigningProfile) => {
    const next = [profile, ...savedProfiles];
    setSavedProfiles(next);
    try {
      localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    pushToast(`Saved "${profile.label}" for 1-click booking`, 'success');
  };

  const handleDeleteProfile = (id: string) => {
    const next = savedProfiles.filter((p) => p.id !== id);
    setSavedProfiles(next);
    try {
      localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    pushToast('Saved signing profile removed', 'info');
  };

  // Referral & Payout Handlers
  const handleSubmitPayoutRequest = async (params: {
    profile: ReferralProfile;
    amount: number;
    method: PayoutMethodId;
    destination: string;
  }) => {
    await submitPayoutRequest(params);
    pushToast(
      `Payout request for $${params.amount.toFixed(2)} submitted! Georgina will confirm shortly.`,
      'success'
    );
  };

  const handleMarkPayoutPaid = async (payout: PayoutRequest, ownerNote?: string) => {
    await markPayoutRequestPaid(payout, ownerNote);
    pushToast(
      `Payout #${payout.id} ($${payout.amount.toFixed(2)}) marked as Paid & balance updated.`,
      'success'
    );
  };

  const handleAdjustReferralCredit = async (profile: ReferralProfile, deltaAmount: number) => {
    const nextBal = await adjustClientCreditBalance(profile, deltaAmount);
    pushToast(
      `Updated ${profile.name}'s Travel Credit balance to $${nextBal.toFixed(2)}.`,
      'success'
    );
  };

  // Navigation helpers
  const handleNavigate = useCallback(
    (tab: CustomerTabKey, options?: NavigateOptions) => {
      setActiveTab(tab);
      if (typeof window !== 'undefined') {
        const cleanPath = window.location.pathname.toLowerCase().replace(/\/+$/, '');
        if (tab === 'privacy' && cleanPath !== '/privacy') {
          window.history.pushState(null, '', '/privacy');
        } else if (tab === 'terms' && cleanPath !== '/terms') {
          window.history.pushState(null, '', '/terms');
        } else if (
          tab !== 'privacy' &&
          tab !== 'terms' &&
          (cleanPath === '/privacy' || cleanPath === '/terms')
        ) {
          window.history.pushState(null, '', '/');
        }
      }
      if (options?.accountIntent) {
        setAccountSubTab(options.accountIntent);
      }
      if (tab === 'home' && options?.section && options.section !== 'overview') {
        const targetId =
          options.section === 'why-choose-us'
            ? 'why-choose-us'
            : options.section === 'loan-signings'
              ? 'loan-signings'
              : 'current-specials';

        let attempts = 0;
        const tryScroll = () => {
          const el = document.getElementById(targetId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else if (attempts < 6) {
            attempts += 1;
            window.setTimeout(tryScroll, 50);
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        };
        window.requestAnimationFrame(tryScroll);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  const handleStartBookingWithPrefill = useCallback((prefill: BookingPrefill) => {
    setBookingPrefill(prefill);
    setActiveTab('book-now');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleClearPrefill = useCallback(() => {
    setBookingPrefill(null);
  }, []);

  const handleMarkAllNotifsRead = () => {
    const next = notifications.map((n) => ({ ...n, unread: false }));
    setNotifications(next);
    try {
      localStorage.setItem(NOTIFS_CACHE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleClearNotifs = () => {
    setNotifications([]);
    try {
      localStorage.removeItem(NOTIFS_CACHE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleSelectNotification = (notif: CustomerNotification) => {
    const next = notifications.map((n) =>
      n.id === notif.id ? { ...n, unread: false } : n
    );
    setNotifications(next);
    try {
      localStorage.setItem(NOTIFS_CACHE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    if (notif.type === 'message' || notif.bookingId.startsWith('MSG-')) {
      setAccountSubTab('messages');
    } else {
      setHighlightBookingId(notif.bookingId);
      setAccountSubTab('appointments');
    }
    setActiveTab('appointments');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toastOverlay =
    toasts.length > 0 ? (
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto card-navy-enamel rounded-xl px-4 py-3 text-on-secondary flex items-center justify-between gap-3 shadow-2xl border border-primary/50"
          >
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
              {toast.tone === 'success' ? (
                <CheckCircle2
                  className="w-4 h-4 text-primary-light shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <Info
                  className="w-4 h-4 text-primary-light shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() =>
                setToasts((prev) => prev.filter((t) => t.id !== toast.id))
              }
              aria-label="Dismiss notification"
              className="text-chrome-light hover:text-primary-light transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    ) : null;

  // Standalone /#owner portal route
  if (isOwnerRoute) {
    return (
      <div className="min-h-screen bg-background text-text-primary flex flex-col font-sans selection:bg-primary selection:text-on-primary scroll-smooth">
        {isOwnerMode ? (
          <OwnerPortal
            bookings={bookings}
            inquiries={inquiries}
            schedule={schedule}
            dateSlotBlocks={dateSlotBlocks}
            paymentsConfig={paymentsConfig}
            onSavePaymentsConfig={handleSavePaymentsConfig}
            onVerifyPaymentAndLock={handleVerifyPaymentAndLock}
            onMarkBookingPaid={handleMarkBookingPaid}
            onTransitionStatus={(booking, nextStatus, opts) =>
              transitionBookingStatus(booking, nextStatus, 'owner', opts)
            }
            onSendUpdatedQuote={handleSendUpdatedQuote}
            onConvertInquiryToBooking={handleConvertInquiryToBooking}
            directThreads={directThreads}
            onSendDirectMessage={handleSendDirectMessage}
            onMarkDirectThreadRead={handleMarkDirectThreadRead}
            onResendReceiptEmail={handleResendReceiptEmail}
            onDeleteBooking={handleDeleteBooking}
            onDeleteInquiry={handleDeleteInquiry}
            onScheduleChange={handleScheduleChange}
            onToggleDateSlotBlock={handleToggleDateSlotBlock}
            onSignOut={handleOwnerSignOut}
            currentUsername={ownerUsername}
            currentPassword={ownerPassword}
            onCredentialsChange={handleCredentialsChange}
            referralProfiles={referralProfiles}
            referrals={referrals}
            payoutRequests={payoutRequests}
            onMarkPayoutPaid={handleMarkPayoutPaid}
            onAdjustReferralCredit={handleAdjustReferralCredit}
            isSynced={isSynced}
            syncError={syncError}
          />
        ) : (
          <OwnerLoginScreen
            storedUsername={ownerUsername}
            storedPassword={ownerPassword}
            onSuccess={handleOwnerLoginSuccess}
            onBackToSite={handleExitOwnerRoute}
          />
        )}
        {toastOverlay}
      </div>
    );
  }

  const authEmailLower = effectiveClientUser?.email?.toLowerCase().trim();
  const activeClientBookingsCount = bookings.filter((b) => {
    const belongs =
      recentBookingIds.includes(b.id) ||
      (effectiveClientUser &&
        (b.userId === effectiveClientUser.uid ||
          (authEmailLower && b.clientEmail.toLowerCase() === authEmailLower)));
    if (!belongs) return false;
    const norm = normalizeBookingStatus(b.status);
    return norm !== 'completed' && norm !== 'cancelled';
  }).length;

  const unreadClientMessagesCount = useMemo(() => {
    if (!effectiveClientUser) return 0;
    return directThreads.reduce((sum, thread) => {
      if (doesThreadBelongToClient(thread, effectiveClientUser)) {
        return sum + (thread.unreadByClientCount || 0);
      }
      return sum;
    }, 0);
  }, [directThreads, effectiveClientUser]);

  return (
    <div className="min-h-screen bg-background text-text-primary flex flex-col font-sans selection:bg-primary selection:text-on-primary scroll-smooth">
      {/* Full-Screen Gilded Welcome Intro (Fresh Home Tabs Only) */}
      <IntroVideoOverlay isOwnerRoute={false} isHomeTab={activeTab === 'home'} />

      {/* Master 3D Gold & Obsidian Multi-Dropdown Header */}
      <Header
        activeTab={activeTab}
        onNavigate={handleNavigate}
        onOpenLoanSigningModal={() => setIsLoanSigningModalOpen(true)}
        notifications={notifications}
        activeBookingsCount={activeClientBookingsCount}
        unreadMessagesCount={unreadClientMessagesCount}
        onMarkAllRead={handleMarkAllNotifsRead}
        onClearNotifs={handleClearNotifs}
        onSelectNotification={handleSelectNotification}
        liveBanner={liveBanner}
        onReviewBanner={() => {
          const isMsgBanner = liveBanner?.bookingId.startsWith('MSG-');
          if (liveBanner && !isMsgBanner) {
            setHighlightBookingId(liveBanner.bookingId);
          }
          setLiveBanner(null);
          setAccountSubTab(isMsgBanner ? 'messages' : 'appointments');
          setActiveTab('appointments');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onDismissBanner={() => setLiveBanner(null)}
      />

      {/* Main Multi-Tab Views */}
      <main className="flex-grow">
        {activeTab === 'home' && (
          <HomeTab
            reviews={reviews}
            onSubmitReview={handleSubmitReview}
            onQuickSchedule={handleStartBookingWithPrefill}
            onQuickBookService={(serviceId) =>
              handleStartBookingWithPrefill({ serviceId })
            }
            onOpenLoanSigningModal={() => setIsLoanSigningModalOpen(true)}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab === 'services' && (
          <PackagesTab
            onSelectService={handleStartBookingWithPrefill}
            onSwitchTab={(tab) => handleNavigate(tab)}
          />
        )}

        {activeTab === 'book-now' && (
          <BookingWizard
            onBookingCreated={handleBookingCreated}
            onInquiryCreated={handleInquiryCreated}
            schedule={schedule}
            existingBookings={bookings}
            dateSlotBlocks={dateSlotBlocks}
            initialPrefill={bookingPrefill}
            onClearPrefill={handleClearPrefill}
            currentUser={effectiveClientUser}
            onAuthSuccess={setCurrentClientUser}
            onOpenLoanSigningModal={() => setIsLoanSigningModalOpen(true)}
          />
        )}

        {activeTab === 'appointments' && (
          <AppointmentsTab
            activeSubTab={accountSubTab}
            onSelectSubTab={setAccountSubTab}
            currentUser={effectiveClientUser}
            onAuthSuccess={setCurrentClientUser}
            onClientSignOut={handleClientSignOut}
            bookings={bookings}
            inquiries={inquiries}
            recentBookingIds={recentBookingIds}
            savedProfiles={savedProfiles}
            paymentsConfig={paymentsConfig}
            referralProfile={activeReferralProfile}
            referrals={referrals}
            payoutRequests={payoutRequests}
            onSubmitPayoutRequest={handleSubmitPayoutRequest}
            onSaveProfile={handleSaveProfile}
            onDeleteProfile={handleDeleteProfile}
            onBookWithProfile={handleStartBookingWithPrefill}
            onBookNow={() => handleNavigate('book-now')}
            highlightBookingId={highlightBookingId}
            onSubmitPaymentProof={handleClientSubmitPaymentProof}
            onApproveQuote={handleClientApproveQuote}
            onDeclineQuote={handleClientDeclineQuote}
            onCancelBooking={(booking) =>
              transitionBookingStatus(booking, 'cancelled', 'client', {
                cancelReason: 'Cancelled by client from My Account portal',
              })
            }
            directThreads={directThreads}
            onSendDirectMessage={handleSendDirectMessage}
            onMarkDirectThreadRead={handleMarkDirectThreadRead}
          />
        )}

        {activeTab === 'service-area' && (
          <ServiceAreaTab
            onBookWithArea={handleStartBookingWithPrefill}
            onNavigate={(tab) => handleNavigate(tab)}
          />
        )}

        {activeTab === 'meet-notary' && (
          <MeetNotaryTab onNavigate={(tab) => handleNavigate(tab)} />
        )}

        {activeTab === 'faq' && <FaqTab onNavigate={(tab) => handleNavigate(tab)} />}

        {activeTab === 'testimonials' && (
          <TestimonialsTab
            reviews={reviews}
            onSubmitReview={handleSubmitReview}
            onBookNow={() => handleNavigate('book-now')}
          />
        )}

        {activeTab === 'contact' && (
          <ContactSection
            onInquiryCreated={handleInquiryCreated}
            currentUser={effectiveClientUser}
            onAuthSuccess={setCurrentClientUser}
            onSignOut={handleClientSignOut}
            onOpenClientPortal={() => {
              setAccountSubTab('appointments');
              setActiveTab('appointments');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'privacy' && (
          <PrivacyPolicyPage onNavigate={(tab) => handleNavigate(tab)} />
        )}

        {activeTab === 'terms' && (
          <TermsOfServicePage onNavigate={(tab) => handleNavigate(tab)} />
        )}
      </main>

      {/* Master 3D Gold & Obsidian Footer */}
      <Footer onNavigate={handleNavigate} />

      {/* Dedicated NNA Loan Signing Quote Request Modal */}
      <LoanSigningQuoteModal
        isOpen={isLoanSigningModalOpen}
        onClose={() => setIsLoanSigningModalOpen(false)}
        onInquiryCreated={handleInquiryCreated}
        currentUser={effectiveClientUser}
        onGoToAppointments={() => {
          setIsLoanSigningModalOpen(false);
          setAccountSubTab('appointments');
          setActiveTab('appointments');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <IzzyChatbot onNavigate={handleNavigate} />

      {toastOverlay}
    </div>
  );
}
