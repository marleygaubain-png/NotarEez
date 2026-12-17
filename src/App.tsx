import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  type Booking,
  type ContactInquiry,
  type WeeklySchedule,
  DEFAULT_WEEKLY_SCHEDULE,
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
import { TestimonialsTab, type ReviewDraftInput } from './components/TestimonialsTab';
import ContactSection from './components/ContactSection';
import OwnerPortal from './components/OwnerPortal';
import OwnerLoginScreen from './components/OwnerLoginScreen';
import { IntroVideoOverlay } from './components/IntroVideoOverlay';
import { CheckCircle2, Info, X } from 'lucide-react';

// Import Firestore instance and methods
import { db } from './lib/firebase';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';

const RECENT_BOOKINGS_KEY = 'notareez_recent_booking_ids';
const SAVED_PROFILES_KEY = 'notareez_saved_signing_profiles';
const REVIEWS_CACHE_KEY = 'notareez_reviews';
const NOTIFS_CACHE_KEY = 'notareez_customer_notifications';

const isOwnerHash = () => {
  if (typeof window === 'undefined') return false;
  const normalized = window.location.hash
    .toLowerCase()
    .replace(/^#\/?/, '')
    .split(/[/?#]/)[0];
  return normalized === 'owner';
};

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

  const [activeTab, setActiveTab] = useState<CustomerTabKey>('home');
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

  // Track previous booking snapshots to detect live owner status/fee updates for this client
  const prevBookingsMapRef = useRef<Map<string, Booking>>(new Map());
  const recentBookingIdsRef = useRef<string[]>(recentBookingIds);
  recentBookingIdsRef.current = recentBookingIds;

  const pushToast = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'success') => {
      const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      setToasts((prev) => [...prev, { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    [],
  );

  const addNotification = useCallback((notif: Omit<CustomerNotification, 'id' | 'timestamp' | 'unread'>) => {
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
  }, []);

  // Apply dynamic white-label gold-obsidian CSS variables and document metadata
  useEffect(() => {
    applySiteThemeAndMetadata(isOwnerRoute);
  }, [isOwnerRoute]);

  // Listen for URL hash changes to toggle the standalone /#owner portal route
  useEffect(() => {
    const handleRouteChange = () => {
      const onOwner = isOwnerHash();
      setIsOwnerRoute(onOwner);
      if (!onOwner) {
        setIsOwnerMode(false);
      }
    };
    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('popstate', handleRouteChange);
    return () => {
      window.removeEventListener('hashchange', handleRouteChange);
      window.removeEventListener('popstate', handleRouteChange);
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
            await setDoc(doc(db, 'bookings', b.id), b);
          }
        }
        const storedInquiries = localStorage.getItem('notareez_inquiries');
        if (storedInquiries) {
          const list: ContactInquiry[] = JSON.parse(storedInquiries);
          for (const inq of list) {
            await setDoc(doc(db, 'inquiries', inq.id), inq);
          }
        }
      } catch (err) {
        console.warn('Could not sync older offline bookings to cloud on mount:', err);
      }
    };
    syncLocalToCloud();
  }, []);

  // 1. Subscribe to Bookings real-time (robust client-side sorting + live client status notifications)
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
            new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
        );

        // Detect live status or fee changes on this user's own recent bookings
        if (prevBookingsMapRef.current.size > 0 && recentBookingIdsRef.current.length > 0) {
          for (const b of list) {
            if (!recentBookingIdsRef.current.includes(b.id)) continue;
            const prev = prevBookingsMapRef.current.get(b.id);
            if (!prev) continue;

            if (prev.status !== b.status) {
              const title = `Appointment ${b.id} is now ${b.status.toUpperCase()}`;
              const sub = `${b.date} at ${b.timeSlot} · Est. Total $${b.estimatedTotal.toFixed(2)}`;
              setLiveBanner({ bookingId: b.id, title, sub });
              addNotification({
                bookingId: b.id,
                title,
                message: `Georgina updated your signing status to ${b.status}.`,
                type: 'status',
              });
            } else if (prev.estimatedTotal !== b.estimatedTotal) {
              const title = `Updated Travel & Total Quote for ${b.id}`;
              const sub = `New Agreed Total: $${b.estimatedTotal.toFixed(2)} (Travel $${b.estimatedTravelFee.toFixed(2)})`;
              setLiveBanner({ bookingId: b.id, title, sub });
              addNotification({
                bookingId: b.id,
                title,
                message: sub,
                type: 'status',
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
          `Live database sync notice: ${error.message}. Offline backup active.`,
        );
        setIsSynced(false);
      },
    );
    return () => unsubscribe();
  }, [addNotification]);

  // 2. Subscribe to Inquiries real-time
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
            new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
        );
        setInquiries(list);
        localStorage.setItem('notareez_inquiries', JSON.stringify(list));
      },
      (error) => {
        console.error('Error syncing inquiries from Firestore:', error);
      },
    );
    return () => unsubscribe();
  }, []);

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
            console.error('Error setting default schedule:', err),
          );
          setSchedule(DEFAULT_WEEKLY_SCHEDULE);
        }
      },
      (error) => {
        console.error('Error syncing schedule from Firestore:', error);
      },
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
            console.error('Error setting default owner auth:', err),
          );
        }
      },
      (error) => {
        console.error('Error syncing owner credentials from Firestore:', error);
      },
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
            new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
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
      },
    );
    return () => unsubscribe();
  }, []);

  // Owner Portal handlers (preserved verbatim)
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
    } catch (error) {
      console.error('Error updating schedule in Firestore:', error);
    }
  };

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
      title: `Booking Confirmed (${newBooking.id})`,
      message: `${newBooking.date} at ${newBooking.timeSlot} · Total $${newBooking.estimatedTotal.toFixed(2)} (includes calculated travel fee).`,
      type: 'booking',
    });
    setLiveBanner({
      bookingId: newBooking.id,
      title: `Appointment ${newBooking.id} Confirmed`,
      sub: `${newBooking.date} at ${newBooking.timeSlot} · Total $${newBooking.estimatedTotal.toFixed(2)}`,
    });
    pushToast(`Appointment ${newBooking.id} confirmed!`, 'success');

    try {
      await setDoc(doc(db, 'bookings', newBooking.id), newBooking);
    } catch (error) {
      console.error('Error creating booking in Firestore:', error);
    }
  };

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
      await setDoc(doc(db, 'inquiries', newInquiry.id), newInquiry);
    } catch (error) {
      console.error('Error creating inquiry in Firestore:', error);
    }
  };

  const handleStatusChange = async (bookingId: string, status: Booking['status']) => {
    const updated = bookings.map((b) => (b.id === bookingId ? { ...b, status } : b));
    setBookings(updated);
    localStorage.setItem('notareez_bookings', JSON.stringify(updated));
    try {
      await updateDoc(doc(db, 'bookings', bookingId), { status });
    } catch (error) {
      console.error('Error updating booking status in Firestore:', error);
    }
  };

  const handleUpdateBookingFee = async (
    bookingId: string,
    travelFee: number,
    notaryFee: number,
    totalFee: number,
  ) => {
    const updated = bookings.map((b) =>
      b.id === bookingId
        ? {
            ...b,
            estimatedTravelFee: travelFee,
            estimatedNotaryFee: notaryFee,
            estimatedTotal: totalFee,
          }
        : b,
    );
    setBookings(updated);
    localStorage.setItem('notareez_bookings', JSON.stringify(updated));
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        estimatedTravelFee: travelFee,
        estimatedNotaryFee: notaryFee,
        estimatedTotal: totalFee,
      });
    } catch (error) {
      console.error('Error updating booking fee in Firestore:', error);
    }
  };

  const handleConvertInquiryToBooking = async (
    newBooking: Booking,
    inquiryId: string,
  ) => {
    const updatedBookings = [newBooking, ...bookings];
    const updatedInquiries = inquiries.filter((i) => i.id !== inquiryId);

    setBookings(updatedBookings);
    setInquiries(updatedInquiries);
    localStorage.setItem('notareez_bookings', JSON.stringify(updatedBookings));
    localStorage.setItem('notareez_inquiries', JSON.stringify(updatedInquiries));

    try {
      await setDoc(doc(db, 'bookings', newBooking.id), newBooking);
      await deleteDoc(doc(db, 'inquiries', inquiryId));
    } catch (error) {
      console.error('Error converting inquiry to booking in Firestore:', error);
    }
  };

  const handleDeleteBooking = async (bookingId: string) => {
    const updated = bookings.filter((b) => b.id !== bookingId);
    setBookings(updated);
    localStorage.setItem('notareez_bookings', JSON.stringify(updated));
    try {
      await deleteDoc(doc(db, 'bookings', bookingId));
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

  // Navigation helpers
  const handleNavigate = useCallback(
    (tab: CustomerTabKey, options?: NavigateOptions) => {
      setActiveTab(tab);
      if (options?.accountIntent) {
        setAccountSubTab(options.accountIntent);
      }
      if (tab === 'home' && options?.section && options.section !== 'overview') {
        const targetId =
          options.section === 'why-choose-us'
            ? 'home-why-choose-us'
            : 'home-current-specials';
        window.setTimeout(() => {
          const el = document.getElementById(targetId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }, 60);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [],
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
      n.id === notif.id ? { ...n, unread: false } : n,
    );
    setNotifications(next);
    try {
      localStorage.setItem(NOTIFS_CACHE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    setHighlightBookingId(notif.bookingId);
    setAccountSubTab('appointments');
    setActiveTab('appointments');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Standalone /#owner portal route (preserved completely untouched)
  if (isOwnerRoute) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] text-[#1E242B] flex flex-col font-sans selection:bg-[#C8A45D] selection:text-[#11161F] scroll-smooth">
        {isOwnerMode ? (
          <OwnerPortal
            bookings={bookings}
            inquiries={inquiries}
            onStatusChange={handleStatusChange}
            onDeleteBooking={handleDeleteBooking}
            onDeleteInquiry={handleDeleteInquiry}
            onUpdateBookingFee={handleUpdateBookingFee}
            onConvertInquiryToBooking={handleConvertInquiryToBooking}
            schedule={schedule}
            onScheduleChange={handleScheduleChange}
            onSignOut={handleOwnerSignOut}
            currentUsername={ownerUsername}
            currentPassword={ownerPassword}
            onCredentialsChange={handleCredentialsChange}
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
      </div>
    );
  }

  const activeClientBookingsCount = bookings.filter(
    (b) =>
      recentBookingIds.includes(b.id) &&
      (b.status === 'confirmed' || b.status === 'pending'),
  ).length;

  return (
    <div className="min-h-screen bg-background text-text-primary flex flex-col font-sans selection:bg-primary selection:text-on-primary scroll-smooth">
      {/* Full-Screen Gilded Welcome Intro (Fresh Home Tabs Only) */}
      <IntroVideoOverlay isOwnerRoute={false} isHomeTab={activeTab === 'home'} />

      {/* Master 3D Gold & Obsidian Multi-Dropdown Header */}
      <Header
        activeTab={activeTab}
        onNavigate={handleNavigate}
        notifications={notifications}
        activeBookingsCount={activeClientBookingsCount}
        onMarkAllRead={handleMarkAllNotifsRead}
        onClearNotifs={handleClearNotifs}
        onSelectNotification={handleSelectNotification}
        liveBanner={liveBanner}
        onReviewBanner={() => {
          if (liveBanner) {
            setHighlightBookingId(liveBanner.bookingId);
          }
          setLiveBanner(null);
          setAccountSubTab('appointments');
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
            initialPrefill={bookingPrefill}
            onClearPrefill={handleClearPrefill}
          />
        )}

        {activeTab === 'appointments' && (
          <AppointmentsTab
            activeSubTab={accountSubTab}
            onSelectSubTab={setAccountSubTab}
            bookings={bookings}
            recentBookingIds={recentBookingIds}
            savedProfiles={savedProfiles}
            onSaveProfile={handleSaveProfile}
            onDeleteProfile={handleDeleteProfile}
            onBookWithProfile={handleStartBookingWithPrefill}
            onBookNow={() => handleNavigate('book-now')}
            highlightBookingId={highlightBookingId}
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
          <ContactSection onInquiryCreated={handleInquiryCreated} />
        )}
      </main>

      {/* Master 3D Gold & Obsidian Footer */}
      <Footer onNavigate={handleNavigate} />

      {/* Subtle Toast Notifications */}
      {toasts.length > 0 && (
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
      )}
    </div>
  );
}
