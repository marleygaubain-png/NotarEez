import React, { useEffect, useState } from 'react';
import {
  NOTARY_SERVICES,
  TRAVEL_OPTIONS,
  TRAVEL_BRACKETS,
  Booking,
  ClientUserProfile,
  ContactInquiry,
  DateSlotBlocks,
  WeeklySchedule,
  isTypicalWorkingHour,
  isSlotLockedStatus,
} from '../types';
import type { BookingPrefill } from '../config/siteConfig';
import { 
  Calendar as CalendarIcon, Clock, MapPin, User, Mail, Phone, 
  ChevronRight, ChevronLeft, CheckCircle2, AlertCircle, 
  ShieldCheck, Calculator, Building, Landmark, FileText, Info,
  Navigation, Loader2, Lock, Eye, EyeOff, UserPlus, LogIn, UserCheck, Briefcase,
  Gift, Tag, Check, X
} from 'lucide-react';
import ContactQRCode from './ContactQRCode';
import { fetchTripDistanceQuote, type TripDistanceResponse } from '../services/tripDistanceService';
import {
  formatAuthErrorMessage,
  registerClientWithPassword,
  signInClientWithGoogle,
  signInClientWithPassword,
} from '../services/clientAuthService';
import {
  roundCurrency,
  validateReferralCodeForBooking,
  type ReferralValidationResult,
} from '../services/referralService';

interface BookingWizardProps {
  onBookingCreated: (booking: Booking) => void;
  onInquiryCreated: (inquiry: ContactInquiry) => void;
  schedule: WeeklySchedule;
  existingBookings?: Booking[];
  dateSlotBlocks?: DateSlotBlocks;
  initialPrefill?: BookingPrefill | null;
  onClearPrefill?: () => void;
  currentUser: ClientUserProfile | null;
  onAuthSuccess?: (profile: ClientUserProfile) => void;
  onOpenLoanSigningModal?: () => void;
}

export default function BookingWizard({
  onBookingCreated,
  onInquiryCreated,
  schedule,
  existingBookings = [],
  dateSlotBlocks = {},
  initialPrefill,
  onClearPrefill,
  currentUser,
  onAuthSuccess,
  onOpenLoanSigningModal,
}: BookingWizardProps) {
  const [step, setStep] = useState(1);
  
  // Step 1: Service & Quantity & Location Type
  const [selectedServiceId, setSelectedServiceId] = useState(NOTARY_SERVICES[0].id);
  const [quantity, setQuantity] = useState(1);
  const [locationType, setLocationType] = useState('home'); // home, office, hospital, nursing_home
  
  // Step 2: Location Address & Distance Bracket
  const [streetAddress, setStreetAddress] = useState('');
  const [city, setCity] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [distanceBracketId, setDistanceBracketId] = useState('under_10');
  const [customDistanceMiles, setCustomDistanceMiles] = useState(45);

  // Step 3: Date & Time
  const [selectedDate, setSelectedDate] = useState(''); // YYYY-MM-DD
  const [selectedSlot, setSelectedSlot] = useState(''); // e.g., "10:00 AM"
  const [currentMonth, setCurrentMonth] = useState(new Date()); // For inline calendar navigation

  // Step 4: Contact Details & Client Account Login
  const [clientName, setClientName] = useState(currentUser?.name || '');
  const [clientEmail, setClientEmail] = useState(currentUser?.email || '');
  const [clientPhone, setClientPhone] = useState(currentUser?.phone || '');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [authMode, setAuthMode] = useState<'register' | 'signin'>('register');
  const [accountPassword, setAccountPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Step 5: Success State
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);

  // Referral Code & Travel Credit State (Step 4 — strictly toward Travel Fee per FL Ch. 117)
  const [referralInput, setReferralInput] = useState('');
  const [applyingReferral, setApplyingReferral] = useState(false);
  const [referralError, setReferralError] = useState<string | null>(null);
  const [appliedReferral, setAppliedReferral] = useState<ReferralValidationResult | null>(null);
  const [applyTravelCredit, setApplyTravelCredit] = useState(false);

  // Live driving mileage calculation state (Step 2)
  const [calculatingTrip, setCalculatingTrip] = useState(false);
  const [tripCalcError, setTripCalcError] = useState<string | null>(null);
  const [tripCalcResult, setTripCalcResult] = useState<TripDistanceResponse | null>(null);

  useEffect(() => {
    if (currentUser) {
      setClientName((prev) => prev || currentUser.name || '');
      setClientEmail(currentUser.email || '');
      setClientPhone((prev) => prev || currentUser.phone || '');
    }
  }, [currentUser]);

  // Sync quick-schedule / package / saved-profile prefill into wizard state
  useEffect(() => {
    if (!initialPrefill) return;
    if (initialPrefill.serviceId) setSelectedServiceId(initialPrefill.serviceId);
    if (typeof initialPrefill.quantity === 'number' && initialPrefill.quantity >= 1) {
      setQuantity(initialPrefill.quantity);
    }
    if (initialPrefill.locationType) setLocationType(initialPrefill.locationType);
    if (initialPrefill.streetAddress !== undefined) setStreetAddress(initialPrefill.streetAddress);
    if (initialPrefill.city !== undefined) setCity(initialPrefill.city);
    if (initialPrefill.zipCode !== undefined) setZipCode(initialPrefill.zipCode);
    if (initialPrefill.distanceBracketId) setDistanceBracketId(initialPrefill.distanceBracketId);
    if (typeof initialPrefill.customDistanceMiles === 'number' && initialPrefill.customDistanceMiles >= 41) {
      setCustomDistanceMiles(initialPrefill.customDistanceMiles);
    }
    if (initialPrefill.clientName !== undefined) setClientName(initialPrefill.clientName);
    if (initialPrefill.clientEmail !== undefined) setClientEmail(initialPrefill.clientEmail);
    if (initialPrefill.clientPhone !== undefined) setClientPhone(initialPrefill.clientPhone);
    if (initialPrefill.additionalNotes !== undefined) setAdditionalNotes(initialPrefill.additionalNotes);
    setCreatedBooking(null);
    setTripCalcResult(null);
    setTripCalcError(null);
    setStep(1);
    onClearPrefill?.();
  }, [initialPrefill, onClearPrefill]);

  const handleCalculateExactTrip = async () => {
    const parts = [streetAddress.trim(), city.trim(), zipCode.trim() ? `FL ${zipCode.trim()}` : 'FL'].filter(Boolean);
    if (!streetAddress.trim() && !city.trim() && !zipCode.trim()) {
      setTripCalcError('Please enter your street address, city, or ZIP code first.');
      return;
    }

    setCalculatingTrip(true);
    setTripCalcError(null);
    try {
      const quote = await fetchTripDistanceQuote(parts.join(', '));
      setTripCalcResult(quote);
      setDistanceBracketId(quote.calculation.bracket.id);
      if (quote.calculation.bracket.id === 'over_40') {
        setCustomDistanceMiles(quote.calculation.billedMiles);
      }
    } catch (err) {
      setTripCalcResult(null);
      setTripCalcError(
        err instanceof Error
          ? err.message
          : 'Could not calculate driving distance right now. Please select a distance bracket manually below.',
      );
    } finally {
      setCalculatingTrip(false);
    }
  };

  // Weekly Work Schedule checks for Instant Booking vs Forced Inquiry
  const getDayOfWeek = (dateStr: string) => {
    if (!dateStr) return '';
    const dateParts = dateStr.split('-');
    const dateObj = new Date(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2]));
    return dateObj.toLocaleDateString('en-US', { weekday: 'long' });
  };

  const getSlotStatus = (dateStr: string, slotStr: string) => {
    if (!dateStr || !slotStr || !schedule) return 'home';
    const day = getDayOfWeek(dateStr);
    return (schedule[day] && schedule[day][slotStr]) || 'home';
  };

  const getSlotDisableReason = (dateStr: string, slotStr: string): '' | 'Booked' | 'Blocked' | 'Off' => {
    if (!dateStr) return '';
    const isLockedByBooking = existingBookings.some(
      (b) => b.date === dateStr && b.timeSlot === slotStr && isSlotLockedStatus(b.status)
    );
    if (isLockedByBooking) return 'Booked';
    if (dateSlotBlocks[`${dateStr}|${slotStr}`]) return 'Blocked';
    if (getSlotStatus(dateStr, slotStr) === 'unavailable') return 'Off';
    return '';
  };

  const isForcedInquiry = selectedDate && selectedSlot ? (
    !isTypicalWorkingHour(getDayOfWeek(selectedDate), selectedSlot) || getSlotStatus(selectedDate, selectedSlot) === 'away'
  ) : false;

  // Helper lists & functions
  const selectedService = NOTARY_SERVICES.find(s => s.id === selectedServiceId) || NOTARY_SERVICES[0];
  const selectedLocation = TRAVEL_OPTIONS.find(l => l.id === locationType) || TRAVEL_OPTIONS[0];
  const selectedDistanceBracket = TRAVEL_BRACKETS.find(b => b.id === distanceBracketId) || TRAVEL_BRACKETS[0];

  // Dynamically calculate estimated fees (FL Ch. 117: discounts/credits apply ONLY to Travel Fee)
  const calculateEstimatedFees = () => {
    const notaryFee = selectedService.fee * quantity;
    let baseTravelFee = 0;

    if (selectedDistanceBracket.id === 'over_40') {
      const extraMiles = Math.max(0, customDistanceMiles - 40);
      baseTravelFee = 60 + extraMiles * 1.0;
    } else {
      baseTravelFee = selectedDistanceBracket.fee;
    }

    const referralDiscount = appliedReferral?.valid
      ? roundCurrency(Math.min(appliedReferral.discountAmount ?? 10, baseTravelFee))
      : 0;

    const availableCredit = roundCurrency(Math.max(0, currentUser?.travelCreditBalance ?? 0));
    const remainingTravelAfterReferral = roundCurrency(Math.max(0, baseTravelFee - referralDiscount));
    const travelCreditApplied =
      applyTravelCredit && availableCredit > 0 && !isForcedInquiry
        ? roundCurrency(Math.min(availableCredit, remainingTravelAfterReferral))
        : 0;

    const travelFee = roundCurrency(Math.max(0, baseTravelFee - referralDiscount - travelCreditApplied));

    return {
      notaryFee,
      baseTravelFee,
      referralDiscount,
      travelCreditApplied,
      travelFee,
      total: roundCurrency(notaryFee + travelFee),
    };
  };

  const {
    notaryFee,
    baseTravelFee,
    referralDiscount,
    travelCreditApplied,
    travelFee,
    total,
  } = calculateEstimatedFees();

  const handleApplyReferralCode = async () => {
    setReferralError(null);
    if (!referralInput.trim()) {
      setReferralError('Please enter a referral code.');
      return;
    }
    setApplyingReferral(true);
    try {
      const res = await validateReferralCodeForBooking({
        code: referralInput,
        clientEmail: currentUser?.email || clientEmail,
        currentUser,
        existingBookings,
      });
      if (!res.valid) {
        setAppliedReferral(null);
        setReferralError(res.error || 'Invalid referral code.');
      } else {
        setAppliedReferral(res);
      }
    } finally {
      setApplyingReferral(false);
    }
  };

  // Custom Inline Calendar Logic
  const daysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const startDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const handleMonthNav = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentMonth);
    if (direction === 'prev') {
      newDate.setMonth(newDate.getMonth() - 1);
    } else {
      newDate.setMonth(newDate.getMonth() + 1);
    }
    // Prevent navigating to past months
    const today = new Date();
    today.setHours(0,0,0,0);
    const checkDate = new Date(newDate.getFullYear(), newDate.getMonth() + 1, 0);
    if (checkDate >= today) {
      setCurrentMonth(newDate);
    }
  };

  const renderCalendarDays = () => {
    const totalDays = daysInMonth(currentMonth);
    const startDay = startDayOfMonth(currentMonth);
    const today = new Date();
    today.setHours(0,0,0,0);

    const dayCells: React.ReactNode[] = [];

    // Empty blank cells for start day offset
    for (let i = 0; i < startDay; i++) {
      dayCells.push(<div key={`empty-${i}`} className="h-10"></div>);
    }

    // Actual day cells
    for (let d = 1; d <= totalDays; d++) {
      const cellDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), d);
      const isPast = cellDate < today;
      const dateString = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isSelected = selectedDate === dateString;

      dayCells.push(
        <button
          key={`day-${d}`}
          type="button"
          disabled={isPast}
          onClick={() => {
            setSelectedDate(dateString);
            setSelectedSlot(''); // Reset slot on date change
          }}
          className={`h-10 w-10 mx-auto rounded-md flex items-center justify-center text-sm font-semibold tabular-nums transition-all relative cursor-pointer ${
            isPast 
              ? 'text-[#A0A7B2] cursor-not-allowed opacity-45' 
              : isSelected
                ? 'bg-[#11161F] text-[#F5E2AC] border border-[#C8A45D] shadow-sm'
                : 'text-[#1E242B] hover:bg-[#FAF4E6] hover:text-[#6E521F] border border-transparent hover:border-[#C8A45D]/40'
          }`}
        >
          {d}
          {cellDate.getTime() === today.getTime() && (
            <span className={`absolute bottom-1 w-1 h-1 rounded-full ${isSelected ? 'bg-[#F5E2AC]' : 'bg-[#A8833E]'}`}></span>
          )}
        </button>
      );
    }

    return dayCells;
  };

  const timeSlots = {
    standard: [
      "8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", 
      "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM", "6:00 PM"
    ],
    afterHours: [
      "6:00 AM", "7:00 AM", "7:00 PM", "8:00 PM", "9:00 PM", "10:00 PM"
    ],
    emergency: [
      "11:00 PM", "12:00 AM", "1:00 AM", "2:00 AM", "3:00 AM", "4:00 AM", "5:00 AM"
    ]
  };

  // Step Validation Helpers
  const isStepValid = () => {
    if (step === 1) return true; // Service and location always selected
    if (step === 2) {
      return streetAddress.trim() !== '' && city.trim() !== '' && zipCode.trim() !== '';
    }
    if (step === 3) {
      return selectedDate !== '' && selectedSlot !== '';
    }
    if (step === 4) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const basicValid =
        emailRegex.test(clientEmail.trim()) &&
        (currentUser || authMode === 'signin' || clientName.trim() !== '');
      if (!basicValid) return false;
      if (!currentUser) {
        if (accountPassword.length < 6) return false;
        if (authMode === 'register' && accountPassword !== confirmPassword) return false;
      }
      return true;
    }
    return true;
  };

  const handleNext = () => {
    if (isStepValid()) {
      if (step < 5) {
        setStep(step + 1);
      }
    }
  };

  const handlePrev = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const { profile } = await signInClientWithGoogle();
      onAuthSuccess?.(profile);
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err).message);
    } finally {
      setAuthSubmitting(false);
    }
  };

  // Complete Booking Submission or Inquiry Submission (requires authenticated client session)
  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStepValid() || authSubmitting) return;
    setAuthError(null);
    setAuthSubmitting(true);

    try {
      let activeUserId = currentUser?.uid;
      let activeName = (clientName || currentUser?.name || '').trim();
      let activeEmail = (currentUser?.email || clientEmail).trim();

      if (!currentUser) {
        if (authMode === 'register') {
          const { profile } = await registerClientWithPassword({
            name: activeName,
            email: activeEmail,
            password: accountPassword,
            phone: clientPhone.trim() || undefined,
          });
          activeUserId = profile.uid;
          activeName = profile.name;
          activeEmail = profile.email;
          onAuthSuccess?.(profile);
        } else {
          const { profile } = await signInClientWithPassword({
            email: activeEmail,
            password: accountPassword,
          });
          activeUserId = profile.uid;
          activeName = activeName || profile.name;
          activeEmail = profile.email;
          onAuthSuccess?.(profile);
        }
      }

      if (isForcedInquiry) {
        // Create Inquiry linked to authenticated client
        const inquiryId = 'INQ-' + Math.floor(100000 + Math.random() * 900000);
        const serviceName = selectedService.name;
        const fullInquiryMessage = `[Forced Inquiry via Work Schedule] [Requested Slot: ${selectedDate} at ${selectedSlot}] client wants ${serviceName} (x${quantity}) at ${streetAddress}, ${city}, FL ${zipCode}. Travel Bracket: ${selectedDistanceBracket.milesRange}. Customer Note: ${additionalNotes}`;

        const newInquiry: ContactInquiry = {
          id: inquiryId,
          userId: activeUserId,
          name: activeName || 'Client',
          email: activeEmail,
          phone: clientPhone.trim(),
          message: fullInquiryMessage,
          createdAt: new Date().toISOString(),
          unreadByOwnerCount: 0,
          unreadByClientCount: 0,
        };

        onInquiryCreated(newInquiry);
        setAccountPassword('');
        setConfirmPassword('');
        setStep(5);
      } else {
        const bookingId = 'BK-' + Math.floor(100000 + Math.random() * 900000);
        const nowIso = new Date().toISOString();

        // Re-validate referral code against final authenticated user/email before writing booking
        let verifiedReferral: ReferralValidationResult | null = null;
        if (appliedReferral?.valid && appliedReferral.code) {
          const recheck = await validateReferralCodeForBooking({
            code: appliedReferral.code,
            clientEmail: activeEmail,
            currentUser: currentUser ?? (activeUserId ? {
              uid: activeUserId,
              name: activeName,
              email: activeEmail,
              role: 'client',
              createdAt: nowIso,
              updatedAt: nowIso,
            } : null),
            existingBookings,
          });
          if (recheck.valid) {
            verifiedReferral = recheck;
          } else {
            setAppliedReferral(null);
            setReferralError(recheck.error || 'Referral code is no longer eligible.');
            setAuthSubmitting(false);
            return;
          }
        }

        const finalReferralDiscount = verifiedReferral
          ? roundCurrency(Math.min(verifiedReferral.discountAmount ?? 10, baseTravelFee))
          : 0;
        const finalTravelFee = roundCurrency(
          Math.max(0, baseTravelFee - finalReferralDiscount - travelCreditApplied)
        );
        const finalTotal = roundCurrency(notaryFee + finalTravelFee);

        const newBooking: Booking = {
          id: bookingId,
          userId: activeUserId,
          clientName: activeName || 'Client',
          clientEmail: activeEmail,
          clientPhone: clientPhone.trim() || 'Not provided',
          serviceId: selectedServiceId,
          quantity,
          locationType,
          customAddress: `${streetAddress}, ${city}, FL ${zipCode}`,
          distanceBracketId: distanceBracketId,
          customDistanceMiles: distanceBracketId === 'over_40' ? customDistanceMiles : undefined,
          date: selectedDate,
          timeSlot: selectedSlot,
          additionalNotes: additionalNotes.trim() !== '' ? additionalNotes : undefined,
          estimatedNotaryFee: notaryFee,
          baseTravelFee,
          estimatedTravelFee: finalTravelFee,
          estimatedTotal: finalTotal,
          ...(verifiedReferral
            ? {
                referralCodeUsed: verifiedReferral.code,
                referrerUid: verifiedReferral.referrerUid,
                referrerName: verifiedReferral.referrerName,
                referralDiscountAmount: finalReferralDiscount,
                referralRewardFulfilled: false,
              }
            : {}),
          ...(travelCreditApplied > 0 ? { travelCreditApplied } : {}),
          status: 'pending_review',
          slotLocked: false,
          statusHistory: [
            {
              status: 'pending_review',
              label: 'Pending Review',
              timestamp: nowIso,
              actor: 'client',
              note: 'Booking request submitted online',
            },
          ],
          emailLog: [],
          unreadByOwnerCount: 0,
          unreadByClientCount: 0,
          createdAt: nowIso
        };

        onBookingCreated(newBooking);
        setCreatedBooking(newBooking);
        setAccountPassword('');
        setConfirmPassword('');
        setStep(5);
      }
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err).message);
    } finally {
      setAuthSubmitting(false);
    }
  };

  // Location type styling icon selectors
  const getLocationIcon = (id: string) => {
    switch (id) {
      case 'home': return <MapPin className="w-4 h-4 text-[#8E6B2A]" />;
      case 'office': return <Building className="w-4 h-4 text-[#8E6B2A]" />;
      case 'hospital': return <AlertCircle className="w-4 h-4 text-[#8E6B2A]" />;
      case 'nursing_home': return <Landmark className="w-4 h-4 text-[#8E6B2A]" />;
      default: return <MapPin className="w-4 h-4 text-[#8E6B2A]" />;
    }
  };

  return (
    <section id="booking-section" className="tab-panel-active bg-background text-text-primary">
      
      {/* Executive Obsidian Header Band */}
      <div className="hero-bg text-on-secondary py-14 px-4 md:px-8 border-b border-primary/40">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 text-primary-light text-xs font-semibold uppercase tracking-[0.2em] mb-3">
            <CalendarIcon className="w-3.5 h-3.5 text-primary-light" />
            <span>Book Georgina Online</span>
          </div>
          <h2 className="font-slab heading-gold-foil text-3xl sm:text-5xl font-bold mb-3 [text-wrap:balance]">
            Schedule a Notarization
          </h2>
          <div className="divider-art-deco max-w-xs mx-auto mb-4" />
          <p className="text-chrome-light text-sm max-w-xl mx-auto leading-relaxed">
            Choose your services, calculate travel distance, select a convenient date, and secure your appointment in less than 2 minutes.
          </p>
        </div>
      </div>
      <div className="chrome-divider" />

      {/* Booking Certificate Container on Warm Parchment */}
      <div className="max-w-4xl mx-auto py-12 md:py-16 px-4 md:px-8">
        <div className="card-chrome-enamel rounded-2xl overflow-hidden">
          
          {/* Step Progress Bar (Midnight Notary Ink Header Strip) */}
          {step < 5 && (
            <div className="bg-[#11161F] px-6 py-4 border-b border-[#C8A45D]/35 flex justify-between items-center overflow-x-auto gap-4">
              {[
                { s: 1, label: 'Service' },
                { s: 2, label: 'Travel' },
                { s: 3, label: 'Date & Time' },
                { s: 4, label: 'Contact' }
              ].map((stepItem, index) => {
                const isCompleted = step > stepItem.s;
                const isActive = step === stepItem.s;

                return (
                  <div key={stepItem.s} className="flex items-center gap-2.5 shrink-0">
                    <span className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold font-mono tabular-nums transition-all ${
                      isCompleted 
                        ? 'bg-[#C8A45D] text-[#11161F]' 
                        : isActive
                          ? 'bg-[#C8A45D]/20 text-[#F5E2AC] border border-[#EAD196]'
                          : 'bg-[#1A2230] text-[#8A94A6] border border-[#2D384B]'
                    }`}>
                      {isCompleted ? '✓' : stepItem.s}
                    </span>
                    <span className={`text-xs font-display tracking-wider uppercase whitespace-nowrap ${
                      isActive ? 'text-[#F5E2AC] font-bold' : isCompleted ? 'text-[#E6E1D6]' : 'text-[#8A94A6]'
                    }`}>
                      {stepItem.label}
                    </span>
                    {index < 3 && <span className="text-[#C8A45D]/40 text-xs ml-1 font-sans">→</span>}
                  </div>
                );
              })}
            </div>
          )}

          <form onSubmit={handleSubmitBooking} className="p-6 sm:p-8 md:p-10">
            
            {/* Step 1: Select Service, Quantity and Location Type */}
            {step === 1 && (
              <div className="space-y-7 animate-fadeIn">
                <div className="border-b border-[#C8A45D]/25 pb-4">
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#11161F]">
                    Select Notary Services & Meeting Type
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C6470] mt-1">
                    Which document types do you need notarized and where?
                  </p>
                </div>

                {onOpenLoanSigningModal && (
                  <div className="p-4 rounded-xl bg-[#11161F] text-[#F7F4EC] border border-[#C8A45D]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-bold text-[#F5E2AC]">
                        <Briefcase className="w-3.5 h-3.5 shrink-0" />
                        Title Company, Escrow Officer, Lender or Realtor?
                      </span>
                      <p className="text-xs text-[#CFD5DF] leading-relaxed">
                        Loan signings (Purchases, Refinances, HELOCs, Reverse Mortgages) are quoted custom—not billed through the $10/act calculator.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenLoanSigningModal}
                      className="btn-enamel-red px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shrink-0 cursor-pointer"
                    >
                      Request Loan Signing Quote
                    </button>
                  </div>
                )}

                {/* Service Picker */}
                <div className="space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-[0.14em] text-[#755928]">
                    1. Select Notary Act
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {NOTARY_SERVICES.map((srv) => {
                      const isSelected = selectedServiceId === srv.id;
                      return (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={() => {
                            setSelectedServiceId(srv.id);
                            if (srv.id === 'ron') {
                              setLocationType('ron_only');
                            } else if (locationType === 'ron_only') {
                              setLocationType('home');
                            }
                          }}
                          className={`p-4 rounded-lg border text-left flex items-start gap-3.5 transition-all cursor-pointer ${
                            isSelected 
                              ? 'bg-[#FAF4E6] border-[#A8833E] shadow-[0_0_0_2px_rgba(200,164,93,0.3)]' 
                              : 'bg-white border-[#D8CEB8] hover:border-[#C8A45D] hover:bg-[#FAF8F3]'
                          }`}
                        >
                          <span className={`p-2 rounded-md shrink-0 mt-0.5 ${
                            isSelected ? 'bg-[#11161F] text-[#F5E2AC]' : 'bg-[#FAF8F3] border border-[#C8A45D]/40 text-[#755928]'
                          }`}>
                            <FileText className="w-4 h-4" />
                          </span>
                          <div>
                            <h4 className="font-display font-bold text-sm tracking-wide text-[#11161F]">
                              {srv.name}
                            </h4>
                            <p className="text-xs text-[#4A5360] mt-1 leading-relaxed">
                              {srv.description}
                            </p>
                            <span className="inline-block mt-2 text-xs font-mono font-bold text-[#6E521F]">
                              {srv.feeLabel}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quantity & Meeting Format */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start pt-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-[0.14em] text-[#755928] mb-1.5">
                      2. Quantity of Notarial Acts
                    </label>
                    <p className="text-xs text-[#5C6470] mb-3">
                      Number of seals/signatures needed across your documents.
                    </p>
                    <div className="flex items-center gap-3">
                      <button 
                        type="button"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="w-11 h-11 bg-[#FAF8F3] border border-[#C8A45D]/50 text-[#11161F] rounded-lg hover:bg-[#FAF4E6] hover:border-[#A8833E] text-xl font-bold flex items-center justify-center transition cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-16 text-center text-xl font-mono tabular-nums font-bold text-[#11161F] bg-white border border-[#C8A45D]/40 py-2 rounded-lg select-none">
                        {quantity}
                      </span>
                      <button 
                        type="button"
                        onClick={() => setQuantity(quantity + 1)}
                        className="w-11 h-11 bg-[#FAF8F3] border border-[#C8A45D]/50 text-[#11161F] rounded-lg hover:bg-[#FAF4E6] hover:border-[#A8833E] text-xl font-bold flex items-center justify-center transition cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Meeting Location Type Picker */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-[0.14em] text-[#755928] mb-1.5">
                      3. Notary Meeting Format
                    </label>
                    <p className="text-xs text-[#5C6470] mb-3">
                      Where should Georgina meet you for the notarization?
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {TRAVEL_OPTIONS.map((opt) => {
                        const isSelected = locationType === opt.id;
                        const isDisabled = selectedServiceId === 'ron' && opt.id !== 'ron_only';

                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => setLocationType(opt.id)}
                            className={`p-3 rounded-lg border text-left flex items-center gap-2 text-xs transition-all min-h-[44px] cursor-pointer ${
                              isDisabled 
                                ? 'opacity-30 cursor-not-allowed border-dashed border-gray-300'
                                : isSelected 
                                  ? 'bg-[#FAF4E6] border-[#A8833E] text-[#11161F] font-bold shadow-[0_0_0_1px_rgba(168,131,62,0.4)]' 
                                  : 'bg-white border-[#D8CEB8] text-[#3A424E] hover:border-[#C8A45D] hover:bg-[#FAF8F3]'
                            }`}
                          >
                            <span className="shrink-0">{getLocationIcon(opt.id)}</span>
                            <span className="truncate font-semibold text-xs">{opt.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Address & Distance details */}
            {step === 2 && (
              <div className="space-y-6 animate-fadeIn">
                <div className="border-b border-[#C8A45D]/25 pb-4">
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#11161F]">
                    Provide Travel & Distance Information
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C6470] mt-1">
                    We come directly to your specified location in Central Florida.
                  </p>
                </div>

                {/* Input Details */}
                <div className="space-y-3.5">
                  <label className="block text-xs font-bold uppercase tracking-[0.14em] text-[#755928]">
                    1. Meeting Address
                  </label>
                  <div className="space-y-3">
                    <input 
                      type="text" 
                      placeholder="Street Address, Apt / Suite / Unit / Hospital Room #"
                      value={streetAddress}
                      onChange={(e) => setStreetAddress(e.target.value)}
                      required
                      className="input-vellum w-full px-4 py-3 text-sm min-h-[46px]"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input 
                        type="text" 
                        placeholder="City (Central Florida Area)"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        required
                        className="input-vellum w-full px-4 py-3 text-sm min-h-[46px]"
                      />
                      <input 
                        type="text" 
                        placeholder="Zip Code"
                        maxLength={5}
                        value={zipCode}
                        onChange={(e) => setZipCode(e.target.value.replace(/\D/g, ''))}
                        required
                        className="input-vellum w-full px-4 py-3 text-sm font-mono min-h-[46px]"
                      />
                    </div>
                  </div>

                  {/* Live Distance & Travel Fee Calculator Action */}
                  <div className="pt-1 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FAF4E6] border border-[#C8A45D]/50">
                      <div className="text-xs text-[#3A424E]">
                        <span className="font-bold text-[#6E521F] block">
                          Auto-Calculate Mileage &amp; Travel Fee
                        </span>
                        <span>
                          Calculates exact driving mileage from our private Eagle Lake dispatch hub and selects your matching fee tier automatically.
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={calculatingTrip || (!streetAddress.trim() && !city.trim() && !zipCode.trim())}
                        onClick={handleCalculateExactTrip}
                        className="btn-enamel-navy px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-primary-light inline-flex items-center justify-center gap-2 shrink-0 min-h-[42px] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        {calculatingTrip ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Calculating...</span>
                          </>
                        ) : (
                          <>
                            <Navigation className="w-4 h-4" />
                            <span>Calculate Mileage &amp; Fee</span>
                          </>
                        )}
                      </button>
                    </div>

                    {tripCalcError && (
                      <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{tripCalcError}</span>
                      </div>
                    )}

                    {tripCalcResult && (
                      <div className="p-4 rounded-xl bg-[#11161F] border border-[#C8A45D]/50 text-[#F7F4EC] flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
                        <div className="space-y-0.5">
                          <span className="text-[11px] uppercase tracking-wider font-bold text-[#F5E2AC] block">
                            Calculated Driving Distance &amp; Fee
                          </span>
                          <p className="text-xs text-[#CFD5DF]">
                            <strong className="text-white font-mono text-sm">
                              {tripCalcResult.calculation.distanceMiles.toFixed(1)} miles
                            </strong>
                            {tripCalcResult.calculation.durationLabel
                              ? ` (~${tripCalcResult.calculation.durationLabel} drive)`
                              : ''}{' '}
                            · {tripCalcResult.calculation.rateBreakdown}
                          </p>
                        </div>
                        <div className="text-left sm:text-right shrink-0">
                          <span className="text-[10px] uppercase tracking-wider text-[#B8C0CC] block">
                            Matched Travel Fee
                          </span>
                          <span className="font-mono font-bold text-lg text-[#F5E2AC] tabular-nums">
                            ${tripCalcResult.calculation.travelFee.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Distance bracket calculator selection */}
                <div className="space-y-3 pt-2">
                  <label className="block text-xs font-bold uppercase tracking-[0.14em] text-[#755928]">
                    2. Travel Distance Tier (Calculated Automatically From Eagle Lake, FL)
                  </label>
                  <p className="text-xs text-[#5C6470]">
                    Use the mileage calculator above to match your exact driving distance automatically, or select your tier below.
                  </p>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {TRAVEL_BRACKETS.map((brk) => {
                      const isSelected = distanceBracketId === brk.id;
                      return (
                        <button
                          key={brk.id}
                          type="button"
                          onClick={() => setDistanceBracketId(brk.id)}
                          className={`p-3 rounded-lg border text-center flex flex-col justify-center items-center gap-1 transition-all min-h-[68px] cursor-pointer ${
                            isSelected
                              ? 'bg-[#11161F] border-[#C8A45D] text-[#F7F4EC] shadow-md'
                              : 'bg-white border-[#D8CEB8] text-[#3A424E] hover:border-[#C8A45D] hover:bg-[#FAF8F3]'
                          }`}
                        >
                          <span className={`text-[11px] font-medium ${isSelected ? 'text-[#CFD5DF]' : 'text-[#5C6470]'}`}>
                            {brk.milesRange}
                          </span>
                          <span className={`font-mono tabular-nums font-bold text-xs ${isSelected ? 'text-[#F5E2AC]' : 'text-[#6E521F]'}`}>
                            {brk.id === 'over_40' ? 'Starts $60' : `$${brk.fee}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {distanceBracketId === 'over_40' && (
                    <div className="p-4 bg-[#FAF8F3] rounded-lg border border-[#C8A45D]/40 animate-fadeIn">
                      <label className="block text-xs font-semibold text-[#11161F] mb-2">
                        Select Estimated Distance (Miles)
                      </label>
                      <div className="flex items-center gap-4">
                        <input 
                           type="range" 
                           min="41" 
                           max="200" 
                           value={Math.min(200, Math.max(41, customDistanceMiles))}
                           onChange={(e) => setCustomDistanceMiles(parseInt(e.target.value))}
                           className="w-full accent-[#A8833E] bg-[#E5DEC9] rounded-lg h-2 cursor-pointer"
                        />
                        <span className="text-[#6E521F] font-mono tabular-nums font-bold text-sm bg-white px-3 py-1.5 rounded-md border border-[#C8A45D]/40 shrink-0">
                           {customDistanceMiles} mi
                        </span>
                      </div>
                      <p className="text-xs text-[#4A5360] mt-2">
                        Calculated at $60.00 base for up to 40 miles, plus $1.00 for every additional mile (Total: ${60 + Math.max(0, customDistanceMiles - 40)}).
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Step 3: Calendar Date and Slot Picker */}
            {step === 3 && (
              <div className="space-y-6 animate-fadeIn">
                <div className="border-b border-[#C8A45D]/25 pb-4">
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#11161F]">
                    Select Date & Time
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C6470] mt-1">
                    Pick a date and convenient slot. Same-day & after-hours appointments are available.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  
                  {/* Inline Calendar - 7 Cols */}
                  <div className="md:col-span-7 bg-[#FAF8F3] rounded-lg border border-[#C8A45D]/40 p-4 sm:p-5">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="font-display font-bold text-base text-[#11161F]">
                        {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
                      </h4>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleMonthNav('prev')}
                          className="p-2 rounded-md bg-white border border-[#C8A45D]/40 text-[#1E242B] hover:bg-[#FAF4E6] transition cursor-pointer"
                          aria-label="Previous month"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMonthNav('next')}
                          className="p-2 rounded-md bg-white border border-[#C8A45D]/40 text-[#1E242B] hover:bg-[#FAF4E6] transition cursor-pointer"
                          aria-label="Next month"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Weekdays header */}
                    <div className="grid grid-cols-7 gap-1 text-center text-xs text-[#755928] font-display font-bold mb-2">
                      {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(w => (
                        <div key={w} className="h-7 flex items-center justify-center">{w}</div>
                      ))}
                    </div>

                    {/* Calendar grid */}
                    <div className="grid grid-cols-7 gap-1 text-center">
                      {renderCalendarDays()}
                    </div>
                  </div>

                  {/* Time Slots - 5 Cols */}
                  <div className="md:col-span-5 space-y-3.5">
                    <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#755928]">
                      Available Time Slots
                    </h4>
                    {selectedDate === '' ? (
                      <div className="p-8 rounded-lg bg-[#FAF8F3] border border-[#C8A45D]/35 text-center text-sm text-[#5C6470] italic">
                        Please select a date on the calendar to view available slots.
                      </div>
                    ) : (
                      <div className="space-y-4 max-h-[310px] overflow-y-auto pr-1">
                        
                        {/* Standard Slots */}
                        <div>
                          <span className="text-xs text-[#5C6470] block mb-1.5 font-semibold">
                            Standard Business Hours
                          </span>
                          <div className="grid grid-cols-2 gap-2">
                            {timeSlots.standard.map(slot => {
                              const disableReason = getSlotDisableReason(selectedDate, slot);
                              const isUnavailable = Boolean(disableReason);
                              return (
                                <button
                                  key={slot}
                                  type="button"
                                  disabled={isUnavailable}
                                  onClick={() => setSelectedSlot(slot)}
                                  className={`py-2 px-2.5 rounded-md text-xs font-mono tabular-nums border transition-all min-h-[40px] cursor-pointer ${
                                    selectedSlot === slot 
                                      ? 'bg-[#11161F] text-[#F5E2AC] font-bold border-[#C8A45D] shadow-sm' 
                                      : isUnavailable
                                        ? 'bg-gray-100 text-gray-400 border-gray-200 line-through cursor-not-allowed'
                                        : 'bg-white text-[#1E242B] border-[#D8CEB8] hover:border-[#A8833E] hover:bg-[#FAF4E6]'
                                  }`}
                                >
                                  {slot}{disableReason ? ` (${disableReason})` : ''}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* After Hours Slots */}
                        <div>
                          <span className="text-xs text-[#755928] block mb-1.5 font-semibold">
                            After-Hours Appointments (+ Travel Premium)
                          </span>
                          <div className="grid grid-cols-2 gap-2">
                            {timeSlots.afterHours.map(slot => {
                              const disableReason = getSlotDisableReason(selectedDate, slot);
                              const isUnavailable = Boolean(disableReason);
                              return (
                                <button
                                  key={slot}
                                  type="button"
                                  disabled={isUnavailable}
                                  onClick={() => setSelectedSlot(slot)}
                                  className={`py-2 px-2.5 rounded-md text-xs font-mono tabular-nums border transition-all min-h-[40px] cursor-pointer ${
                                    selectedSlot === slot 
                                      ? 'bg-[#11161F] text-[#F5E2AC] font-bold border-[#C8A45D] shadow-sm' 
                                      : isUnavailable
                                        ? 'bg-gray-100 text-gray-400 border-gray-200 line-through cursor-not-allowed'
                                        : 'bg-[#FAF4E6] text-[#6E521F] border-[#C8A45D]/45 hover:border-[#A8833E]'
                                  }`}
                                >
                                  {slot}{disableReason ? ` (${disableReason})` : ''}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Late night Slots */}
                        <div>
                          <span className="text-xs text-[#8C2D2D] block mb-1.5 font-semibold">
                            Late Night / Emergency
                          </span>
                          <div className="grid grid-cols-2 gap-2">
                            {timeSlots.emergency.map(slot => {
                              const disableReason = getSlotDisableReason(selectedDate, slot);
                              const isUnavailable = Boolean(disableReason);
                              return (
                                <button
                                  key={slot}
                                  type="button"
                                  disabled={isUnavailable}
                                  onClick={() => setSelectedSlot(slot)}
                                  className={`py-2 px-2.5 rounded-md text-xs font-mono tabular-nums border transition-all min-h-[40px] cursor-pointer ${
                                    selectedSlot === slot 
                                      ? 'bg-[#11161F] text-[#F5E2AC] font-bold border-[#C8A45D] shadow-sm' 
                                      : isUnavailable
                                        ? 'bg-gray-100 text-gray-400 border-gray-200 line-through cursor-not-allowed'
                                        : 'bg-[#FFF5F5] text-[#8C2D2D] border-[#E5B8B8] hover:border-[#B94A4A]'
                                  }`}
                                >
                                  {slot}{disableReason ? ` (${disableReason})` : ''}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                      </div>
                    )}
                  </div>

                </div>

                {selectedDate && selectedSlot && (
                  <div className={`p-4 rounded-lg border flex flex-col sm:flex-row justify-between sm:items-center gap-3 ${
                    isForcedInquiry 
                      ? 'bg-[#FFF9EB] border-[#C8A45D]' 
                      : 'bg-[#F0F7F4] border-[#3E7B62]/40'
                  }`}>
                    <div className="space-y-0.5 text-left">
                      <span className="text-[11px] uppercase font-bold tracking-wider block text-[#5C6470]">
                        Selected Appointment
                      </span>
                      <span className="text-sm font-display font-bold text-[#11161F]">
                        {new Date(selectedDate + 'T00:00:00').toLocaleDateString('default', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })} at{' '}
                        <span className="font-mono text-[#6E521F]">{selectedSlot}</span>
                      </span>
                    </div>
                    
                    <div className={`text-xs font-bold flex items-center gap-1.5 ${
                      isForcedInquiry ? 'text-[#755928]' : 'text-[#1F5E45]'
                    }`}>
                      {isForcedInquiry ? (
                        <>
                          <Info className="w-4 h-4 shrink-0" /> Inquiry &amp; Email Quote Required
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 shrink-0" /> Instant Booking Eligible
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 4: Contact & Confirm Details */}
            {step === 4 && (
              <div className="space-y-6 animate-fadeIn">
                <div className="border-b border-[#C8A45D]/25 pb-4">
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#11161F]">
                    Your Contact Details & Confirmation
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C6470] mt-1">
                    Complete your booking details. We will follow up directly with you.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#1E242B] mb-1.5 uppercase tracking-wider">
                        Full Name
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#755928]">
                          <User className="w-4 h-4" />
                        </span>
                        <input 
                          type="text" 
                          required
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          placeholder="John Doe"
                          className="input-vellum w-full pl-10 pr-4 py-2.5 text-sm min-h-[46px]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#1E242B] mb-1.5 uppercase tracking-wider">
                        Email Address (Used for Login &amp; Updates)
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#755928]">
                          <Mail className="w-4 h-4" />
                        </span>
                        <input 
                          type="email" 
                          required
                          readOnly={Boolean(currentUser)}
                          value={clientEmail}
                          onChange={(e) => setClientEmail(e.target.value)}
                          placeholder="johndoe@example.com"
                          className={`input-vellum w-full pl-10 pr-4 py-2.5 text-sm min-h-[46px] ${currentUser ? 'opacity-80 cursor-not-allowed' : ''}`}
                        />
                      </div>
                    </div>

                    {currentUser ? (
                      <div className="p-3 rounded-xl bg-[#11161F] text-[#F7F4EC] border border-[#C8A45D]/40 flex items-center gap-2.5 text-xs">
                        <UserCheck className="w-4 h-4 text-[#F5E2AC] shrink-0" />
                        <span>
                          Signed in as <strong className="text-[#F5E2AC]">{currentUser.name}</strong> for live portal messaging &amp; push updates.
                        </span>
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-xl bg-[#FAF4E6]/90 border border-[#C8A45D]/45 space-y-2.5">
                        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#EFE9DA]">
                          <button
                            type="button"
                            onClick={() => {
                              setAuthMode('register');
                              setAuthError(null);
                            }}
                            className={`py-1.5 px-2 rounded-md text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                              authMode === 'register'
                                ? 'bg-[#11161F] text-[#F5E2AC]'
                                : 'text-[#4A5360]'
                            }`}
                          >
                            <UserPlus className="w-3 h-3" />
                            <span>Create Password</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAuthMode('signin');
                              setAuthError(null);
                            }}
                            className={`py-1.5 px-2 rounded-md text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                              authMode === 'signin'
                                ? 'bg-[#11161F] text-[#F5E2AC]'
                                : 'text-[#4A5360]'
                            }`}
                          >
                            <LogIn className="w-3 h-3" />
                            <span>Existing Sign In</span>
                          </button>
                        </div>

                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#755928]">
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            value={accountPassword}
                            onChange={(e) => setAccountPassword(e.target.value)}
                            placeholder={
                              authMode === 'register'
                                ? 'Create login password (min. 6 chars)'
                                : 'Enter your account password'
                            }
                            className="input-vellum w-full pl-9 pr-9 py-2 text-xs min-h-[40px]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((s) => !s)}
                            className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-[#5C6470] cursor-pointer"
                            aria-label="Toggle password visibility"
                          >
                            {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>

                        {authMode === 'register' && (
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Confirm password"
                            className="input-vellum w-full px-3 py-2 text-xs min-h-[40px]"
                          />
                        )}

                        <button
                          type="button"
                          disabled={authSubmitting}
                          onClick={handleGoogleSignIn}
                          className="w-full py-1.5 px-3 rounded-lg bg-white border border-[#C8A45D]/50 text-[#11161F] text-[11px] font-bold hover:bg-[#FAF8F3] cursor-pointer"
                        >
                          Or Continue with Google
                        </button>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-[#1E242B] mb-1.5 uppercase tracking-wider">
                        Phone Number <span className="text-[#5C6470] font-normal">(Optional — No Verification)</span>
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#755928]">
                          <Phone className="w-4 h-4" />
                        </span>
                        <input 
                          type="tel" 
                          value={clientPhone}
                          onChange={(e) => setClientPhone(e.target.value)}
                          placeholder="(407) 555-0199"
                          className="input-vellum w-full pl-10 pr-4 py-2.5 text-sm min-h-[46px]"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1E242B] mb-1.5 uppercase tracking-wider">
                      Additional Instructions or Special Notes
                    </label>
                    <textarea 
                      rows={6}
                      value={additionalNotes}
                      onChange={(e) => setAdditionalNotes(e.target.value)}
                      placeholder="e.g. Gate code, documents need two witnesses, hospital floor details, etc."
                      className="input-vellum w-full p-3.5 text-sm resize-none"
                    ></textarea>
                  </div>
                </div>

                {authError && (
                  <div className="p-3 rounded-xl bg-error-surface border border-error-border text-xs text-error font-semibold">
                    {authError}
                  </div>
                )}

                {/* Checklist Requirements */}
                <div className="p-4 bg-[#FAF8F3] rounded-lg border border-[#C8A45D]/40 space-y-2">
                  <h4 className="text-xs font-display font-bold text-[#6E521F] flex items-center gap-1.5 uppercase tracking-wider">
                    <ShieldCheck className="w-4 h-4 text-[#8E6B2A]" /> Important Notary Requirements
                  </h4>
                  <ul className="text-xs text-[#3A424E] space-y-1.5 list-disc pl-5 leading-relaxed">
                    <li>All signatories <strong>must possess active, unexpired government-issued photo identification</strong> (e.g. Driver's license, Passport).</li>
                    <li>Signatories <strong>must be mentally competent, fully aware, and signing under their own free will</strong>.</li>
                    <li>If the document requires independent witnesses, please arrange them or specify in the notes.</li>
                  </ul>
                </div>

                {/* Away/Mobile Forced Inquiry Warning */}
                {isForcedInquiry && (
                  <div className="p-4 bg-[#FFF8E6] rounded-lg border border-[#B08B42] space-y-1.5">
                    <h4 className="text-xs font-display font-bold text-[#755928] flex items-center gap-1.5 uppercase tracking-wider">
                      <Info className="w-4 h-4 text-[#A8833E]" /> Georgina is Away / Custom Slot Selected
                    </h4>
                    <p className="text-xs text-[#3A424E] leading-relaxed">
                      Because Georgina is scheduled outside standard instant-booking hours during this slot, this appointment is <strong className="text-[#755928]">Inquiry Only</strong>. Submit your request below, and Georgina will follow up via <strong className="text-[#755928]">email, live portal chat, and website push notifications</strong> to finalize travel details.
                    </p>
                  </div>
                )}

                {/* Referral Code & Travel Credit Panel (Applies strictly to Travel Fee per FL Ch. 117) */}
                {!isForcedInquiry && (
                  <div className="p-4 sm:p-5 rounded-xl bg-[#FAF4E6] border border-[#C8A45D]/60 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-display font-bold text-[#6E521F] flex items-center gap-1.5 uppercase tracking-wider">
                        <Gift className="w-4 h-4 text-[#8E6B2A]" /> Get $10, Give $10 · Referral &amp; Credits
                      </h4>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#755928]">
                        Applies Strictly to Mobile Travel Fee (FL Ch. 117)
                      </span>
                    </div>

                    {/* First-Time Referral Code Input */}
                    <div className="space-y-2">
                      <label className="block text-[11px] font-bold text-[#3A424E]">
                        Have a Friend&apos;s Referral Code? (Get $10 Off Your First Travel Fee)
                      </label>
                      {appliedReferral?.valid ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#047857]">
                          <div className="flex items-center gap-2 font-bold">
                            <Check className="w-4 h-4 shrink-0" />
                            <span>
                              Code <span className="font-mono">{appliedReferral.code}</span> applied
                              {appliedReferral.referrerName ? ` (Referred by ${appliedReferral.referrerName})` : ''}
                              {' '}— -${referralDiscount.toFixed(2)} off Travel Fee
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setAppliedReferral(null);
                              setReferralInput('');
                              setReferralError(null);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B91C1C] hover:underline cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" /> Remove
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row gap-2">
                          <div className="relative flex-1">
                            <Tag className="w-4 h-4 text-[#8E6B2A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              value={referralInput}
                              onChange={(e) => {
                                setReferralInput(e.target.value.toUpperCase());
                                setReferralError(null);
                              }}
                              placeholder="Enter referral code (e.g., MA4821)"
                              className="input-vellum w-full pl-9 pr-3 py-2 text-xs font-mono uppercase tracking-wider min-h-[40px]"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={applyingReferral || !referralInput.trim()}
                            onClick={handleApplyReferralCode}
                            className="btn-enamel-navy px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider text-primary-light min-h-[40px] cursor-pointer disabled:opacity-45"
                          >
                            {applyingReferral ? 'Checking...' : 'Apply Code'}
                          </button>
                        </div>
                      )}
                      {referralError && (
                        <p className="text-xs font-semibold text-[#B91C1C]">{referralError}</p>
                      )}
                    </div>

                    {/* Signed-in Travel Credit Balance Toggle */}
                    {currentUser && (currentUser.travelCreditBalance ?? 0) > 0 && (
                      <label className="flex items-center justify-between gap-3 p-3 rounded-lg bg-white border border-[#C8A45D]/50 cursor-pointer">
                        <div className="flex items-center gap-2.5 text-xs">
                          <input
                            type="checkbox"
                            checked={applyTravelCredit}
                            onChange={(e) => setApplyTravelCredit(e.target.checked)}
                            className="accent-[#B58B2E] w-4 h-4"
                          />
                          <div>
                            <span className="font-bold text-[#11161F] block">
                              Apply Travel Credit (${(currentUser.travelCreditBalance ?? 0).toFixed(2)} available)
                            </span>
                            <span className="text-[11px] text-[#5C6470]">
                              Applies toward your Mobile Travel Fee only (Statutory Notary Fee remains untouched).
                            </span>
                          </div>
                        </div>
                        {applyTravelCredit && travelCreditApplied > 0 && (
                          <span className="font-mono font-bold text-xs text-[#047857] shrink-0">
                            -${travelCreditApplied.toFixed(2)}
                          </span>
                        )}
                      </label>
                    )}
                  </div>
                )}

                {/* Itemized Estimate Review Card */}
                <div className="bg-[#11161F] text-[#F7F4EC] p-5 rounded-lg border border-[#C8A45D]/40">
                  <h4 className="font-display font-bold text-sm text-[#F5E2AC] mb-3.5 flex items-center gap-2 uppercase tracking-wider">
                    <Calculator className="w-4 h-4 text-[#C8A45D]" />
                    Itemized Quote Summary
                  </h4>
                  <div className="grid grid-cols-2 gap-y-2 text-xs text-[#CFD5DF]">
                    <span>Service chosen:</span>
                    <span className="text-right text-[#F7F4EC] font-semibold">{selectedService.name}</span>

                    <span>Quantity of acts:</span>
                    <span className="text-right text-[#F7F4EC] font-mono tabular-nums">{quantity}x</span>

                    <span>FL Statutory Notary Fee ({quantity} x ${selectedService.fee}):</span>
                    <span className="text-right text-[#F7F4EC] font-mono tabular-nums">${notaryFee.toFixed(2)}</span>

                    <span>Travel destination:</span>
                    <span className="text-right text-[#F7F4EC]">{selectedLocation.name}</span>

                    <span>Base Mobile Travel Fee:</span>
                    <span className="text-right text-[#F7F4EC] font-mono tabular-nums">${baseTravelFee.toFixed(2)}</span>

                    {referralDiscount > 0 && (
                      <>
                        <span className="text-[#86EFAC]">
                          Referral Discount ({appliedReferral?.code} — Travel Fee only):
                        </span>
                        <span className="text-right text-[#86EFAC] font-mono tabular-nums">
                          -${referralDiscount.toFixed(2)}
                        </span>
                      </>
                    )}

                    {travelCreditApplied > 0 && (
                      <>
                        <span className="text-[#86EFAC]">
                          Travel Credit Applied (Travel Fee only):
                        </span>
                        <span className="text-right text-[#86EFAC] font-mono tabular-nums">
                          -${travelCreditApplied.toFixed(2)}
                        </span>
                      </>
                    )}

                    {(referralDiscount > 0 || travelCreditApplied > 0) && (
                      <>
                        <span className="font-semibold text-[#F7F4EC]">Net Mobile Travel Fee:</span>
                        <span className="text-right text-[#F7F4EC] font-mono font-bold tabular-nums">
                          ${travelFee.toFixed(2)}
                        </span>
                      </>
                    )}

                    <span className="font-display font-bold text-[#F5E2AC] text-sm mt-2 pt-3 border-t border-[#C8A45D]/30">
                      Estimated Total:
                    </span>
                    <span className="text-right text-[#F5E2AC] text-lg font-bold font-mono tabular-nums mt-2 pt-3 border-t border-[#C8A45D]/30">
                      ${total.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Step 5: SUCCESS RECEIPT */}
            {step === 5 && (
              <div className="text-center py-6 space-y-6 animate-fadeIn">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-2 ${
                  isForcedInquiry 
                    ? 'bg-[#FAF4E6] border-2 border-[#C8A45D] text-[#755928]' 
                    : 'bg-[#11161F] border-2 border-[#C8A45D] text-[#F5E2AC]'
                }`}>
                  {isForcedInquiry ? (
                    <Info className="w-8 h-8" />
                  ) : (
                    <CheckCircle2 className="w-8 h-8" />
                  )}
                </div>
                
                {isForcedInquiry ? (
                  <div>
                    <h3 className="font-display text-2xl md:text-3xl font-bold text-[#11161F]">
                      Inquiry Request Sent!
                    </h3>
                    <p className="text-xs text-[#755928] font-mono font-semibold mt-1 uppercase tracking-wider">
                      Status: Pending Administrative Review
                    </p>
                    <p className="text-sm text-[#4A5360] mt-2 max-w-md mx-auto leading-relaxed">
                      Thank you for your request! Your inquiry has been sent to <strong>Georgina Aubain</strong>. She will review your address and reply via <strong>email, live portal chat, and website push notifications</strong> to finalize details.
                    </p>
                  </div>
                ) : (
                  <div>
                    <h3 className="font-display text-2xl md:text-3xl font-bold text-[#11161F]">
                      Booking Request Received!
                    </h3>
                    <p className="text-xs text-[#755928] font-mono font-bold mt-1 uppercase tracking-wider">
                      Booking Ref: {createdBooking ? createdBooking.id : 'BK-REQUEST'} · Pending Notary Confirmation
                    </p>
                    <p className="text-sm text-[#4A5360] mt-2 max-w-md mx-auto leading-relaxed">
                      Your request has been sent to <strong>Georgina Aubain</strong> along with an email confirmation. Track live status updates, enable website push alerts, or message Georgina anytime in <strong>My Account</strong>.
                    </p>
                  </div>
                )}

                {/* Ticket and QR Code Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch max-w-3xl mx-auto">
                  {/* Embossed Executive Receipt */}
                  <div className="card-midnight-gilded w-full text-left font-mono flex flex-col justify-between overflow-hidden">
                    <div className="p-5 border-b border-dashed border-[#C8A45D]/35 text-center">
                      <span className="text-xs text-[#F5E2AC] font-display font-bold tracking-[0.18em] block uppercase">
                        NotarEez Signing Services
                      </span>
                      <span className="text-[10px] text-[#B8C0CC] uppercase tracking-wider">
                        Orlando & Central Florida Mobile
                      </span>
                    </div>

                    <div className="p-5 space-y-3 text-xs text-[#CFD5DF] flex-grow">
                      <div className="flex justify-between gap-2">
                        <span className="text-[#9BA4B2]">CLIENT:</span>
                        <span className="text-[#F7F4EC] font-bold text-right">{clientName}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#9BA4B2]">EMAIL:</span>
                        <span className="text-[#F7F4EC] text-right truncate max-w-[180px]">{clientEmail}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#9BA4B2]">APPT DATE:</span>
                        <span className="text-[#F7F4EC] text-right">
                          {selectedDate && new Date(selectedDate + 'T00:00:00').toLocaleDateString('default', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#9BA4B2]">APPT TIME:</span>
                        <span className="text-[#F5E2AC] font-bold text-right">{selectedSlot}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#9BA4B2]">SERVICE:</span>
                        <span className="text-[#F7F4EC] text-right max-w-[165px] truncate">{selectedService.name} (x{quantity})</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#9BA4B2]">LOCATION:</span>
                        <span className="text-[#F7F4EC] text-right max-w-[165px] truncate">{streetAddress}, {city}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#9BA4B2]">TYPE:</span>
                        <span className="text-[#EAD196] font-bold text-right">{isForcedInquiry ? 'OFFSITE INQUIRY' : 'ONLINE BOOKING'}</span>
                      </div>
                      {(createdBooking?.referralDiscountAmount || createdBooking?.travelCreditApplied) ? (
                        <div className="flex justify-between gap-2 text-[#86EFAC]">
                          <span>TRAVEL SAVINGS:</span>
                          <span className="font-bold text-right">
                            -${((createdBooking?.referralDiscountAmount ?? 0) + (createdBooking?.travelCreditApplied ?? 0)).toFixed(2)}
                          </span>
                        </div>
                      ) : null}
                    </div>
                    
                    <div className="p-5 border-t border-[#C8A45D]/35 bg-[#0D121A]">
                      <div className="flex justify-between font-bold text-[#F5E2AC] text-sm tabular-nums">
                        <span>EST. VALUE:</span>
                        <span>${(createdBooking?.estimatedTotal ?? total).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* QR Code */}
                  <ContactQRCode />
                </div>

                <div className="pt-4 flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setSelectedDate('');
                      setSelectedSlot('');
                      setStreetAddress('');
                      setCity('');
                      setZipCode('');
                      setClientName('');
                      setClientEmail('');
                      setClientPhone('');
                      setAdditionalNotes('');
                      setAppliedReferral(null);
                      setReferralInput('');
                      setReferralError(null);
                      setApplyTravelCredit(false);
                      setCreatedBooking(null);
                    }}
                    className="btn-gilded-gold px-7 py-3 text-xs uppercase min-h-[44px]"
                  >
                    Schedule Another
                  </button>
                </div>
              </div>
            )}

            {/* Back & Next controls */}
            {step < 5 && (
              <div className="flex justify-between items-center mt-8 pt-6 border-t border-[#C8A45D]/25">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={step === 1}
                  className={`flex items-center gap-1.5 px-5 py-2.5 rounded-md text-xs font-semibold uppercase tracking-wider border transition-all min-h-[44px] ${
                    step === 1 
                      ? 'text-gray-400 border-transparent cursor-not-allowed opacity-35' 
                      : 'bg-white text-[#1E242B] border-[#C8A45D]/50 hover:bg-[#FAF4E6] hover:border-[#A8833E] cursor-pointer'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" /> Back
                </button>

                {step === 4 ? (
                  <button
                    type="submit"
                    disabled={!isStepValid() || authSubmitting}
                    className="btn-enamel-red flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-[0.14em] min-h-[44px] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    {authSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {isForcedInquiry ? 'Confirm Inquiry Request' : 'Confirm Booking'}
                        </span>
                        <ChevronRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={!isStepValid()}
                    className="btn-enamel-red flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-[0.14em] min-h-[44px] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    Continue <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

          </form>

        </div>
      </div>
    </section>
  );
}
