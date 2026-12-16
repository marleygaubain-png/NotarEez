import React, { useState, useEffect } from 'react';
import { Booking, ContactInquiry, WeeklySchedule, DEFAULT_WEEKLY_SCHEDULE } from './types';
import HeroSection from './components/HeroSection';
import ServiceFees from './components/ServiceFees';
import BookingWizard from './components/BookingWizard';
import ContactSection from './components/ContactSection';
import OwnerPortal from './components/OwnerPortal';
import OwnerLoginScreen from './components/OwnerLoginScreen';
import IntroVideoSplash from './components/IntroVideoSplash';
import { ShieldAlert, BookOpen, Calendar, HelpCircle, Shield, Phone, Sparkles, Scale, CheckSquare, Lock } from 'lucide-react';
import notaryLogo from './assets/images/notary_logo_1785623795805.jpg';

// Import Firestore instance and methods
import { db } from './lib/firebase';
import { collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

const INTRO_SESSION_KEY = 'notareez_intro_played';

const isOwnerHash = () => {
  if (typeof window === 'undefined') return false;
  const normalized = window.location.hash.toLowerCase().replace(/^#\/?/, '').split(/[/?#]/)[0];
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

  const [activeTab, setActiveTab] = useState<'home' | 'rates' | 'book' | 'contact'>('home');
  const [isOwnerRoute, setIsOwnerRoute] = useState<boolean>(() => isOwnerHash());
  const [isOwnerMode, setIsOwnerMode] = useState<boolean>(false);
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (isOwnerHash()) return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    try {
      return window.sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });

  const [ownerUsername, setOwnerUsername] = useState<string>(() => {
    return localStorage.getItem('notareez_owner_username') || 'GMarieA';
  });
  const [ownerPassword, setOwnerPassword] = useState<string>(() => {
    return localStorage.getItem('notareez_owner_password') || '2406Talon';
  });

  // Mark this browser tab as having seen the intro so refreshes & section navigation never replay it
  useEffect(() => {
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }, []);

  // Listen for URL hash changes to toggle the standalone /#owner portal route
  useEffect(() => {
    const handleRouteChange = () => {
      const onOwner = isOwnerHash();
      setIsOwnerRoute(onOwner);
      if (onOwner) {
        setShowIntro(false);
      } else {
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

  useEffect(() => {
    document.title = isOwnerRoute
      ? 'NotarEez — Owner Portal'
      : 'NotarEez Signing Services — Mobile Notary Public';
  }, [isOwnerRoute]);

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
        console.warn("Could not sync older offline bookings to cloud on mount:", err);
      }
    };
    syncLocalToCloud();
  }, []);

  // 1. Subscribe to Bookings real-time (robust client-side sorting)
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'bookings'), (snapshot) => {
      const list: Booking[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as Booking);
      });
      list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      setBookings(list);
      localStorage.setItem('notareez_bookings', JSON.stringify(list));
      setIsSynced(true);
      setSyncError(null);
    }, (error) => {
      console.error("Error syncing bookings from Firestore:", error);
      setSyncError(`Live database sync notice: ${error.message}. Offline backup active.`);
      setIsSynced(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. Subscribe to Inquiries real-time (robust client-side sorting)
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'inquiries'), (snapshot) => {
      const list: ContactInquiry[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as ContactInquiry);
      });
      list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      setInquiries(list);
      localStorage.setItem('notareez_inquiries', JSON.stringify(list));
    }, (error) => {
      console.error("Error syncing inquiries from Firestore:", error);
    });
    return () => unsubscribe();
  }, []);

  // 3. Subscribe to Work Schedule real-time
  useEffect(() => {
    const docRef = doc(db, 'settings', 'schedule');
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as WeeklySchedule;
        setSchedule(data);
        localStorage.setItem('notareez_schedule', JSON.stringify(data));
      } else {
        setDoc(docRef, DEFAULT_WEEKLY_SCHEDULE)
          .catch(err => console.error("Error setting default schedule:", err));
        setSchedule(DEFAULT_WEEKLY_SCHEDULE);
      }
    }, (error) => {
      console.error("Error syncing schedule from Firestore:", error);
    });
    return () => unsubscribe();
  }, []);

  // 4. Subscribe to Owner Credentials real-time
  useEffect(() => {
    const docRef = doc(db, 'settings', 'owner_auth');
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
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
        setDoc(docRef, { username: 'GMarieA', password: '2406Talon' })
          .catch(err => console.error("Error setting default owner auth:", err));
      }
    }, (error) => {
      console.error("Error syncing owner credentials from Firestore:", error);
    });
    return () => unsubscribe();
  }, []);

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
      await setDoc(doc(db, 'settings', 'owner_auth'), { username: newUsername, password: newPassword });
    } catch (error) {
      console.error("Error updating owner credentials in Firestore:", error);
    }
  };

  const handleScheduleChange = async (updated: WeeklySchedule) => {
    setSchedule(updated);
    localStorage.setItem('notareez_schedule', JSON.stringify(updated));
    try {
      await setDoc(doc(db, 'settings', 'schedule'), updated);
    } catch (error) {
      console.error("Error updating schedule in Firestore:", error);
    }
  };

  const handleBookingCreated = async (newBooking: Booking) => {
    const updated = [newBooking, ...bookings];
    setBookings(updated);
    localStorage.setItem('notareez_bookings', JSON.stringify(updated));
    try {
      await setDoc(doc(db, 'bookings', newBooking.id), newBooking);
    } catch (error) {
      console.error("Error creating booking in Firestore:", error);
    }
  };

  const handleInquiryCreated = async (newInquiry: ContactInquiry) => {
    const updated = [newInquiry, ...inquiries];
    setInquiries(updated);
    localStorage.setItem('notareez_inquiries', JSON.stringify(updated));
    try {
      await setDoc(doc(db, 'inquiries', newInquiry.id), newInquiry);
    } catch (error) {
      console.error("Error creating inquiry in Firestore:", error);
    }
  };

  const handleStatusChange = async (bookingId: string, status: Booking['status']) => {
    const updated = bookings.map(b => b.id === bookingId ? { ...b, status } : b);
    setBookings(updated);
    localStorage.setItem('notareez_bookings', JSON.stringify(updated));
    try {
      await updateDoc(doc(db, 'bookings', bookingId), { status });
    } catch (error) {
      console.error("Error updating booking status in Firestore:", error);
    }
  };

  const handleUpdateBookingFee = async (bookingId: string, travelFee: number, notaryFee: number, totalFee: number) => {
    const updated = bookings.map(b => b.id === bookingId ? {
      ...b,
      estimatedTravelFee: travelFee,
      estimatedNotaryFee: notaryFee,
      estimatedTotal: totalFee
    } : b);
    setBookings(updated);
    localStorage.setItem('notareez_bookings', JSON.stringify(updated));
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        estimatedTravelFee: travelFee,
        estimatedNotaryFee: notaryFee,
        estimatedTotal: totalFee
      });
    } catch (error) {
      console.error("Error updating booking fee in Firestore:", error);
    }
  };

  const handleConvertInquiryToBooking = async (newBooking: Booking, inquiryId: string) => {
    const updatedBookings = [newBooking, ...bookings];
    const updatedInquiries = inquiries.filter(i => i.id !== inquiryId);

    setBookings(updatedBookings);
    setInquiries(updatedInquiries);
    localStorage.setItem('notareez_bookings', JSON.stringify(updatedBookings));
    localStorage.setItem('notareez_inquiries', JSON.stringify(updatedInquiries));

    try {
      await setDoc(doc(db, 'bookings', newBooking.id), newBooking);
      await deleteDoc(doc(db, 'inquiries', inquiryId));
    } catch (error) {
      console.error("Error converting inquiry to booking in Firestore:", error);
    }
  };

  const handleDeleteBooking = async (bookingId: string) => {
    const updated = bookings.filter(b => b.id !== bookingId);
    setBookings(updated);
    localStorage.setItem('notareez_bookings', JSON.stringify(updated));
    try {
      await deleteDoc(doc(db, 'bookings', bookingId));
    } catch (error) {
      console.error("Error deleting booking from Firestore:", error);
    }
  };

  const handleDeleteInquiry = async (inquiryId: string) => {
    const updated = inquiries.filter(i => i.id !== inquiryId);
    setInquiries(updated);
    localStorage.setItem('notareez_inquiries', JSON.stringify(updated));
    try {
      await deleteDoc(doc(db, 'inquiries', inquiryId));
    } catch (error) {
      console.error("Error deleting inquiry from Firestore:", error);
    }
  };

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

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#1E242B] flex flex-col font-sans selection:bg-[#C8A45D] selection:text-[#11161F] scroll-smooth">
      
      {/* Full-Screen Gilded Welcome Intro (Fresh Home Tabs Only) */}
      {showIntro && activeTab === 'home' && (
        <IntroVideoSplash onComplete={() => setShowIntro(false)} />
      )}

      {/* Executive Midnight Notary Ink Header */}
      <header className="sticky top-0 z-50 bg-[#11161F]/95 backdrop-blur-md border-b border-[#C8A45D]/35 shadow-[0_6px_24px_rgba(10,13,20,0.35)]">
        <div className="max-w-6xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-8">
          
          {/* Zone 1: 3D Gold Medallion & Single-Line Brand Wordmark */}
          <button 
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-3 group text-left cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#EAD196] focus-visible:outline-offset-4 rounded"
          >
            <span className="emblem-medallion w-10 h-10 shrink-0 block transition-transform duration-200 group-hover:scale-105">
              <span className="emblem-medallion-inner w-full h-full block">
                <img 
                  src={notaryLogo} 
                  alt="NotarEez 3D Gold Medallion" 
                  className="w-full h-full object-cover" 
                  referrerPolicy="no-referrer"
                />
              </span>
            </span>
            <span className="font-display font-bold text-lg tracking-[0.14em] text-[#F7F4EC] uppercase group-hover:text-[#F5E2AC] transition-colors">
              Notar<span className="text-[#EAD196]">Eez</span>
            </span>
          </button>

          {/* Zone 2: Clean Typography Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-xs uppercase tracking-[0.14em] font-semibold">
            {[
              { id: 'home', label: 'Home' },
              { id: 'rates', label: 'Rates' },
              { id: 'book', label: 'Book Online' },
              { id: 'contact', label: 'Contact' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#EAD196] focus-visible:outline-offset-4 ${
                  activeTab === tab.id
                    ? 'text-[#F5E2AC] border-[#C8A45D]'
                    : 'text-[#C8CDD6] hover:text-[#F7F4EC] border-transparent hover:border-[#C8A45D]/40'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary 3D Gilded CTA */}
          <div className="flex items-center shrink-0">
            <button 
              type="button"
              onClick={() => setActiveTab('book')}
              className="btn-gilded-gold px-4 py-2 text-[11px] uppercase whitespace-nowrap shrink-0"
            >
              Book Georgina
            </button>
          </div>

        </div>
      </header>

      {/* Compact Mobile Tab Navigation */}
      <div className="md:hidden sticky top-16 z-40 bg-[#151C28]/95 backdrop-blur-md border-b border-[#C8A45D]/25 px-2 flex justify-around items-center">
        {[
          { id: 'home', label: 'Home' },
          { id: 'rates', label: 'Rates' },
          { id: 'book', label: 'Book' },
          { id: 'contact', label: 'Contact' }
        ].map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`min-h-[44px] px-2.5 text-[11px] uppercase tracking-[0.1em] font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'text-[#F5E2AC] border-[#C8A45D]'
                : 'text-[#B4BCC9] border-transparent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Container Views */}
      <main className="flex-grow">
        <div className="animate-fadeIn">
          {activeTab === 'home' && (
            <HeroSection onTabChange={setActiveTab} />
          )}
          {activeTab === 'rates' && (
            <ServiceFees onBookClick={() => setActiveTab('book')} />
          )}
          {activeTab === 'book' && (
            <BookingWizard 
              onBookingCreated={handleBookingCreated} 
              onInquiryCreated={handleInquiryCreated}
              schedule={schedule}
            />
          )}
          {activeTab === 'contact' && (
            <ContactSection onInquiryCreated={handleInquiryCreated} />
          )}
        </div>
      </main>

      {/* Executive Midnight Notary Ink Footer */}
      <footer className="bg-[#11161F] text-[#E6E1D6] py-12 px-4 md:px-8 border-t border-[#C8A45D]/35">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8 text-center md:text-left">
            
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <span className="emblem-medallion w-12 h-12 shrink-0 block">
                <span className="emblem-medallion-inner w-full h-full block">
                  <img 
                    src={notaryLogo} 
                    alt="NotarEez Official Seal" 
                    className="w-full h-full object-cover" 
                    referrerPolicy="no-referrer"
                  />
                </span>
              </span>
              <div className="space-y-1">
                <h4 className="font-display font-bold text-[#F7F4EC] text-base tracking-[0.16em] uppercase">
                  Notar<span className="text-[#EAD196]">Eez</span>
                </h4>
                <p className="text-[11px] text-[#B8C0CC] tracking-[0.12em] uppercase">
                  Professional · Reliable · Convenient Mobile Notary
                </p>
              </div>
            </div>

            <div className="text-xs text-[#C6CCD6] max-w-md space-y-1.5">
              <p className="font-medium text-[#F7F4EC]">
                © {new Date().getFullYear()} NotarEez Signing Services. All Rights Reserved.
              </p>
              <p className="text-[11px] text-[#9BA4B2] leading-relaxed">
                Notary public services are performed in accordance with Chapter 117 of the Florida Statutes. Travel fees are negotiated and agreed upon in advance.
              </p>
            </div>

            <div className="flex flex-col items-center md:items-end gap-1.5 text-xs">
              <p className="font-editorial italic text-lg text-[#EAD196]">
                Notarizing Made Eez.
              </p>
              <a
                href="tel:4078640625"
                className="text-xs font-mono text-[#C8CDD6] hover:text-[#F5E2AC] transition-colors tracking-wider"
              >
                (407) 864-0625
              </a>
            </div>

          </div>
        </div>
      </footer>

    </div>
  );
}
