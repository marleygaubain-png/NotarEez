import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type {
  Booking,
  ClientUserProfile,
  PayoutMethodId,
  PayoutRequest,
  ReferralCodeIndexEntry,
  ReferralProfile,
  ReferralRecord,
} from '../types';

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function extractFirstName(fullName: string | undefined): string {
  const cleaned = (fullName || '').trim();
  if (!cleaned) return 'Client';
  return cleaned.split(/\s+/)[0].slice(0, 40) || 'Client';
}

export function maskEmail(email: string | undefined): string {
  const trimmed = (email || '').trim().toLowerCase();
  const atIdx = trimmed.indexOf('@');
  if (atIdx <= 0) return 'client***';
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  const firstChar = local.charAt(0) || 'c';
  return `${firstChar}***@${domain}`;
}

/**
 * Generates [First Initial][Last Initial][Last 4 digits of phone] in ALL UPPERCASE.
 * Example: "Marley Aubain" with phone "407-555-4821" -> "MA4821"
 */
export function buildReferralCodeCandidate(name: string, phone?: string): string {
  const words = (name || '')
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z]/g, ''))
    .filter(Boolean);

  const firstInitial = (words[0]?.[0] || 'N').toUpperCase();
  const lastInitial = (
    words.length >= 2
      ? words[words.length - 1][0]
      : words[0]?.length >= 2
      ? words[0][1]
      : 'E'
  ).toUpperCase();

  const phoneDigits = (phone || '').replace(/\D/g, '');
  const lastFour =
    phoneDigits.length >= 4
      ? phoneDigits.slice(-4)
      : phoneDigits.length > 0
      ? phoneDigits.padStart(4, '0')
      : '0000';

  return `${firstInitial}${lastInitial}${lastFour}`;
}

export async function ensureReferralRegistration(params: {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  existingCode?: string;
  existingBalance?: number;
}): Promise<{ referralCode: string; travelCreditBalance: number; profile: ReferralProfile }> {
  const nowIso = new Date().toISOString();
  const profileRef = doc(db, 'referralProfiles', params.uid);

  let existingProfile: ReferralProfile | null = null;
  try {
    const snap = await getDoc(profileRef);
    if (snap.exists()) {
      existingProfile = snap.data() as ReferralProfile;
    }
  } catch (err) {
    console.warn('Could not read existing referralProfile:', err);
  }

  let chosenCode = existingProfile?.referralCode || params.existingCode || '';

  if (!chosenCode) {
    const base = buildReferralCodeCandidate(params.name, params.phone);
    const suffixes = ['', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K'];

    for (const suffix of suffixes) {
      const candidate = `${base}${suffix}`;
      const codeRef = doc(db, 'referralCodes', candidate);
      try {
        const existingCodeSnap = await getDoc(codeRef);
        if (!existingCodeSnap.exists()) {
          chosenCode = candidate;
          const indexEntry: ReferralCodeIndexEntry = {
            code: chosenCode,
            referrerUid: params.uid,
            referrerFirstName: extractFirstName(params.name),
            createdAt: nowIso,
          };
          await setDoc(codeRef, indexEntry);
          break;
        } else {
          const data = existingCodeSnap.data() as ReferralCodeIndexEntry;
          if (data.referrerUid === params.uid) {
            chosenCode = candidate;
            break;
          }
        }
      } catch (err) {
        console.warn(`Referral code availability check failed for ${candidate}:`, err);
      }
    }

    if (!chosenCode) {
      chosenCode = `${base}${Math.floor(Math.random() * 9) + 1}`;
    }
  } else {
    // Make sure code index document also exists
    const codeRef = doc(db, 'referralCodes', chosenCode);
    try {
      const snap = await getDoc(codeRef);
      if (!snap.exists()) {
        await setDoc(codeRef, {
          code: chosenCode,
          referrerUid: params.uid,
          referrerFirstName: extractFirstName(params.name),
          createdAt: nowIso,
        } satisfies ReferralCodeIndexEntry);
      }
    } catch {
      // Non-fatal
    }
  }

  const travelCreditBalance =
    typeof existingProfile?.travelCreditBalance === 'number'
      ? roundCurrency(Math.max(0, existingProfile.travelCreditBalance))
      : roundCurrency(Math.max(0, params.existingBalance ?? 0));

  const nextProfile: ReferralProfile = {
    uid: params.uid,
    name: params.name.trim().slice(0, 120) || 'Client',
    firstName: extractFirstName(params.name),
    maskedEmail: maskEmail(params.email),
    referralCode: chosenCode,
    travelCreditBalance,
    updatedAt: nowIso,
  };

  try {
    await setDoc(profileRef, nextProfile);
  } catch (err) {
    console.warn('Could not persist referralProfile to Firestore:', err);
  }

  return {
    referralCode: chosenCode,
    travelCreditBalance,
    profile: nextProfile,
  };
}

export interface ReferralValidationResult {
  valid: boolean;
  code?: string;
  referrerUid?: string;
  referrerName?: string;
  discountAmount?: number;
  error?: string;
}

export async function validateReferralCodeForBooking(params: {
  code: string;
  clientEmail: string;
  currentUser: ClientUserProfile | null;
  existingBookings: Booking[];
}): Promise<ReferralValidationResult> {
  const normalizedCode = params.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!normalizedCode) {
    return { valid: false, error: 'Please enter a referral code first.' };
  }

  if (
    params.currentUser?.referralCode &&
    params.currentUser.referralCode.toUpperCase() === normalizedCode
  ) {
    return { valid: false, error: 'You cannot use your own referral code.' };
  }

  // First-time booking check across non-cancelled bookings
  const normalizedEmail = params.clientEmail.trim().toLowerCase();
  const hasPriorBooking = params.existingBookings.some((b) => {
    if (b.status === 'cancelled') return false;
    if (params.currentUser?.uid && b.userId === params.currentUser.uid) return true;
    if (normalizedEmail && b.clientEmail.trim().toLowerCase() === normalizedEmail) return true;
    return false;
  });

  if (hasPriorBooking) {
    return {
      valid: false,
      error: 'Referral code discounts apply to first-time bookings only.',
    };
  }

  try {
    const codeRef = doc(db, 'referralCodes', normalizedCode);
    const snap = await getDoc(codeRef);
    if (!snap.exists()) {
      return {
        valid: false,
        error: 'Referral code not found. Please double-check the code with your friend.',
      };
    }

    const entry = snap.data() as ReferralCodeIndexEntry;
    if (params.currentUser?.uid && entry.referrerUid === params.currentUser.uid) {
      return { valid: false, error: 'You cannot use your own referral code.' };
    }

    return {
      valid: true,
      code: entry.code,
      referrerUid: entry.referrerUid,
      referrerName: entry.referrerFirstName,
      discountAmount: 10,
    };
  } catch (err) {
    console.warn('Referral validation failed:', err);
    return {
      valid: false,
      error: 'Unable to validate referral code right now. Please try again.',
    };
  }
}

export async function recordBookingReferralAndCredit(booking: Booking): Promise<void> {
  const nowIso = new Date().toISOString();

  // 1. Record pending referral if code was applied
  if (booking.referralCodeUsed && booking.referrerUid) {
    const refId = `REF-${booking.id}`;
    const record: ReferralRecord = {
      id: refId,
      bookingId: booking.id,
      referrerUid: booking.referrerUid,
      referrerCode: booking.referralCodeUsed,
      referrerName: booking.referrerName || 'Referrer',
      referredFirstName: extractFirstName(booking.clientName),
      referredMaskedEmail: maskEmail(booking.clientEmail),
      discountAmount: roundCurrency(booking.referralDiscountAmount ?? 10),
      rewardAmount: 10,
      status: 'pending',
      createdAt: booking.createdAt || nowIso,
    };
    try {
      await setDoc(doc(db, 'referrals', refId), record);
    } catch (err) {
      console.warn('Failed to write referral record:', err);
    }
  }

  // 2. Deduct any applied Travel Credit from the client's balance
  const creditApplied = roundCurrency(booking.travelCreditApplied ?? 0);
  if (creditApplied > 0 && booking.userId) {
    const profileRef = doc(db, 'referralProfiles', booking.userId);
    try {
      const snap = await getDoc(profileRef);
      if (snap.exists()) {
        const data = snap.data() as ReferralProfile;
        const nextBalance = roundCurrency(Math.max(0, (data.travelCreditBalance || 0) - creditApplied));
        await updateDoc(profileRef, {
          travelCreditBalance: nextBalance,
          updatedAt: nowIso,
        });
        await updateDoc(doc(db, 'users', booking.userId), {
          travelCreditBalance: nextBalance,
          updatedAt: nowIso,
        }).catch(() => undefined);
      }
    } catch (err) {
      console.warn('Failed to deduct travelCreditBalance:', err);
    }
  }
}

export async function fulfillReferralRewardOnCompletion(booking: Booking): Promise<boolean> {
  if (!booking.referralCodeUsed || !booking.referrerUid || booking.referralRewardFulfilled) {
    return false;
  }

  const nowIso = new Date().toISOString();
  const rewardAmount = 10;

  try {
    // 1. Credit $10.00 to referrer's referralProfile
    const referrerProfileRef = doc(db, 'referralProfiles', booking.referrerUid);
    const snap = await getDoc(referrerProfileRef);
    if (snap.exists()) {
      const existing = snap.data() as ReferralProfile;
      const nextBalance = roundCurrency((existing.travelCreditBalance || 0) + rewardAmount);
      await updateDoc(referrerProfileRef, {
        travelCreditBalance: nextBalance,
        updatedAt: nowIso,
      });
    } else {
      await setDoc(referrerProfileRef, {
        uid: booking.referrerUid,
        name: booking.referrerName || 'Referrer',
        firstName: extractFirstName(booking.referrerName),
        maskedEmail: 'c***@client.com',
        referralCode: booking.referralCodeUsed,
        travelCreditBalance: rewardAmount,
        updatedAt: nowIso,
      } satisfies ReferralProfile);
    }

    // 2. Update referral status to 'completed'
    const refDoc = doc(db, 'referrals', `REF-${booking.id}`);
    await updateDoc(refDoc, {
      status: 'completed',
      completedAt: nowIso,
    }).catch(() => undefined);

    // 3. Flag booking to prevent duplicate rewards
    await updateDoc(doc(db, 'bookings', booking.id), {
      referralRewardFulfilled: true,
    }).catch(() => undefined);

    return true;
  } catch (err) {
    console.warn('Error fulfilling referral reward on completion:', err);
    return false;
  }
}

export async function cancelReferralOnBookingCancel(booking: Booking): Promise<void> {
  if (!booking.referralCodeUsed) return;
  try {
    await updateDoc(doc(db, 'referrals', `REF-${booking.id}`), {
      status: 'cancelled',
    }).catch(() => undefined);
  } catch {
    // Ignore if doc didn't exist
  }
}

export async function submitPayoutRequest(params: {
  profile: ReferralProfile;
  amount: number;
  method: PayoutMethodId;
  destination: string;
}): Promise<PayoutRequest> {
  const nowIso = new Date().toISOString();
  const payoutId = 'PAY-' + Math.floor(100000 + Math.random() * 900000);
  const request: PayoutRequest = {
    id: payoutId,
    uid: params.profile.uid,
    clientName: params.profile.name,
    maskedEmail: params.profile.maskedEmail,
    referralCode: params.profile.referralCode,
    amount: roundCurrency(params.amount),
    method: params.method,
    destination: params.destination.trim().slice(0, 120),
    status: 'pending',
    createdAt: nowIso,
  };

  await setDoc(doc(db, 'payoutRequests', payoutId), request);
  return request;
}

export async function markPayoutRequestPaid(
  payout: PayoutRequest,
  ownerNote?: string
): Promise<void> {
  if (payout.status === 'paid') return;
  const nowIso = new Date().toISOString();

  // Deduct paid amount from user's travelCreditBalance
  const profileRef = doc(db, 'referralProfiles', payout.uid);
  const profileSnap = await getDoc(profileRef);
  if (profileSnap.exists()) {
    const data = profileSnap.data() as ReferralProfile;
    const nextBalance = roundCurrency(Math.max(0, (data.travelCreditBalance || 0) - payout.amount));
    await updateDoc(profileRef, {
      travelCreditBalance: nextBalance,
      updatedAt: nowIso,
    });
  }

  await updateDoc(doc(db, 'payoutRequests', payout.id), {
    status: 'paid',
    paidAt: nowIso,
    ...(ownerNote?.trim() ? { ownerNote: ownerNote.trim().slice(0, 200) } : {}),
  });
}

export async function adjustClientCreditBalance(
  profile: ReferralProfile,
  deltaAmount: number
): Promise<number> {
  const nowIso = new Date().toISOString();
  const nextBalance = roundCurrency(Math.max(0, (profile.travelCreditBalance || 0) + deltaAmount));
  await updateDoc(doc(db, 'referralProfiles', profile.uid), {
    travelCreditBalance: nextBalance,
    updatedAt: nowIso,
  });
  return nextBalance;
}
