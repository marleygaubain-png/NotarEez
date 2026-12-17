import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type { ClientUserProfile } from '../types';
import { ensureReferralRegistration } from './referralService';

export function formatAuthErrorMessage(error: unknown): {
  message: string;
  code?: string;
} {
  const raw = error instanceof Error ? error.message : String(error);
  const codeMatch = raw.match(/auth\/[a-z0-9-]+/i);
  const code = codeMatch ? codeMatch[0].toLowerCase() : undefined;

  switch (code) {
    case 'auth/email-already-in-use':
      return {
        code,
        message:
          'An account with this email already exists. Switch to "Sign In" above to enter your password.',
      };
    case 'auth/invalid-email':
      return { code, message: 'Please enter a valid email address.' };
    case 'auth/weak-password':
      return {
        code,
        message: 'Password must be at least 6 characters long.',
      };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        code,
        message: 'Incorrect email or password. Please double-check and try again.',
      };
    case 'auth/too-many-requests':
      return {
        code,
        message: 'Too many attempts. Please wait a moment or reset your password via email.',
      };
    case 'auth/popup-closed-by-user':
      return { code, message: 'Google sign-in popup was closed before completing.' };
    case 'auth/operation-not-allowed':
      return {
        code,
        message:
          'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). Please enable it or use Google Sign-In.',
      };
    default:
      return {
        code,
        message: 'Could not complete authentication. Please verify your email and password.',
      };
  }
}

export async function ensureClientUserProfile(
  user: User,
  overrides?: { name?: string; phone?: string }
): Promise<ClientUserProfile> {
  const nowIso = new Date().toISOString();
  const path = `users/${user.uid}`;
  const docRef = doc(db, 'users', user.uid);

  let existing: ClientUserProfile | null = null;
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      existing = snap.data() as ClientUserProfile;
    }
  } catch (err) {
    if (err instanceof Error && err.message.toLowerCase().includes('permission')) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }

  const baseName = (
    overrides?.name ||
    existing?.name ||
    user.displayName ||
    user.email?.split('@')[0] ||
    'Client'
  )
    .trim()
    .slice(0, 120);
  const baseEmail = (user.email || existing?.email || '').trim().slice(0, 254);
  const resolvedPhone = (overrides?.phone?.trim() || existing?.phone || '').slice(0, 40);

  // Ensure permanent unique referral code & synced Travel Credit Balance
  let referralCode = existing?.referralCode;
  let travelCreditBalance =
    typeof existing?.travelCreditBalance === 'number' ? existing.travelCreditBalance : 0;

  try {
    const reg = await ensureReferralRegistration({
      uid: user.uid,
      name: baseName,
      email: baseEmail,
      phone: resolvedPhone || undefined,
      existingCode: existing?.referralCode,
      existingBalance: travelCreditBalance,
    });
    referralCode = reg.referralCode;
    travelCreditBalance = reg.travelCreditBalance;
  } catch (err) {
    console.warn('Referral registration deferred:', err);
  }

  const profile: ClientUserProfile = {
    uid: user.uid,
    name: baseName,
    email: baseEmail,
    role: 'client',
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
    ...(resolvedPhone ? { phone: resolvedPhone } : {}),
    ...(typeof existing?.pushNotificationsEnabled === 'boolean'
      ? { pushNotificationsEnabled: existing.pushNotificationsEnabled }
      : {}),
    ...(referralCode ? { referralCode } : {}),
    travelCreditBalance,
  };

  try {
    await setDoc(docRef, profile);
  } catch (err) {
    if (err instanceof Error && err.message.toLowerCase().includes('permission')) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
    console.warn('Could not save client profile to Firestore:', err);
  }

  return profile;
}

export async function registerClientWithPassword(params: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<{ user: User; profile: ClientUserProfile }> {
  const cred = await createUserWithEmailAndPassword(
    auth,
    params.email.trim(),
    params.password
  );
  if (params.name.trim()) {
    await updateProfile(cred.user, { displayName: params.name.trim().slice(0, 120) }).catch(
      () => undefined
    );
  }
  const profile = await ensureClientUserProfile(cred.user, {
    name: params.name,
    phone: params.phone,
  });
  return { user: cred.user, profile };
}

export async function signInClientWithPassword(params: {
  email: string;
  password: string;
}): Promise<{ user: User; profile: ClientUserProfile }> {
  const cred = await signInWithEmailAndPassword(
    auth,
    params.email.trim(),
    params.password
  );
  const profile = await ensureClientUserProfile(cred.user);
  return { user: cred.user, profile };
}

export async function signInClientWithGoogle(): Promise<{
  user: User;
  profile: ClientUserProfile;
}> {
  const cred = await signInWithPopup(auth, googleProvider);
  const profile = await ensureClientUserProfile(cred.user);
  return { user: cred.user, profile };
}

export async function sendClientPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutClient(): Promise<void> {
  await signOut(auth);
}
