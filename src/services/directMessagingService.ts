import {
  addDoc,
  collection,
  doc,
  getDoc,
  setDoc,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type { ClientUserProfile, DirectThread } from '../types';

function stripUndefinedFields<T extends object>(obj: T): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      cleaned[k] = v;
    }
  }
  return cleaned;
}

function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36).padStart(7, '0');
}

/**
 * Generates a canonical, Firestore-ID-safe (`^[a-zA-Z0-9_-]+$`, <= 128 chars) thread ID
 * keyed primarily by normalized customer email (or UID fallback), so one customer always
 * retains ONE single persistent 1-on-1 Direct Messaging thread with Georgina across all
 * bookings, quotes, inquiries, and sessions.
 */
export function deriveDirectThreadId(params: {
  email?: string | null;
  uid?: string | null;
}): string {
  const normEmail = (params.email || '').trim().toLowerCase();
  if (normEmail) {
    const slug = normEmail
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 72) || 'client';
    return `thr_${slug}_${fnv1aHex(normEmail)}`;
  }
  const cleanUid = (params.uid || '').trim().replace(/[^a-zA-Z0-9_-]+/g, '').slice(0, 96);
  if (cleanUid) {
    return `thr_uid_${cleanUid}`;
  }
  return `thr_guest_${Date.now().toString(36)}`;
}

export function doesThreadBelongToClient(
  thread: Pick<DirectThread, 'id' | 'customerUid' | 'customerEmail'>,
  clientUser: Pick<ClientUserProfile, 'uid' | 'email'> | null
): boolean {
  if (!clientUser) return false;
  const authEmail = (clientUser.email || '').trim().toLowerCase();
  const canonicalId = deriveDirectThreadId({
    email: authEmail,
    uid: clientUser.uid,
  });
  if (thread.id === canonicalId) return true;
  if (thread.customerUid && thread.customerUid === clientUser.uid) return true;
  if (authEmail && thread.customerEmail.trim().toLowerCase() === authEmail) return true;
  return false;
}

export interface EnsureDirectThreadInput {
  uid?: string;
  name: string;
  email: string;
  phone?: string;
}

/**
 * Ensures a persistent DirectThread document exists in Firestore without overwriting
 * message counts, unread counters, or last message metadata if already created.
 */
export async function ensureDirectThreadForCustomer(
  input: EnsureDirectThreadInput
): Promise<DirectThread> {
  const cleanEmail = (input.email || '').trim().slice(0, 254);
  const cleanName = (input.name || cleanEmail.split('@')[0] || 'Client')
    .trim()
    .slice(0, 120);
  const cleanPhone = (input.phone || '').trim().slice(0, 40);
  const cleanUid = (input.uid || '').trim().slice(0, 128);
  const threadId = deriveDirectThreadId({ email: cleanEmail, uid: cleanUid });
  const nowIso = new Date().toISOString();
  const docPath = `directThreads/${threadId}`;
  const docRef = doc(db, 'directThreads', threadId);

  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const existing = { id: snap.id, ...snap.data() } as DirectThread;
      const merged: DirectThread = {
        ...existing,
        id: threadId,
        customerUid: existing.customerUid || (cleanUid || undefined),
        customerName:
          existing.customerName && existing.customerName !== 'Client'
            ? existing.customerName
            : cleanName,
        customerEmail: existing.customerEmail || cleanEmail,
        customerPhone: existing.customerPhone || (cleanPhone || undefined),
        updatedAt: nowIso,
        unreadByOwnerCount:
          typeof existing.unreadByOwnerCount === 'number'
            ? existing.unreadByOwnerCount
            : 0,
        unreadByClientCount:
          typeof existing.unreadByClientCount === 'number'
            ? existing.unreadByClientCount
            : 0,
        messageCount:
          typeof existing.messageCount === 'number' ? existing.messageCount : 0,
      };
      await setDoc(docRef, stripUndefinedFields(merged), { merge: true });
      return merged;
    }

    const created: DirectThread = {
      id: threadId,
      ...(cleanUid ? { customerUid: cleanUid } : {}),
      customerName: cleanName,
      customerEmail: cleanEmail || 'client@notareez.local',
      ...(cleanPhone ? { customerPhone: cleanPhone } : {}),
      createdAt: nowIso,
      updatedAt: nowIso,
      unreadByOwnerCount: 0,
      unreadByClientCount: 0,
      messageCount: 0,
    };
    await setDoc(docRef, stripUndefinedFields(created));
    return created;
  } catch (err) {
    if (err instanceof Error && err.message.toLowerCase().includes('permission')) {
      handleFirestoreError(err, OperationType.WRITE, docPath);
    }
    throw err;
  }
}

export async function appendDirectMessageToThread(params: {
  thread: EnsureDirectThreadInput & {
    id?: string;
    unreadByOwnerCount?: number;
    unreadByClientCount?: number;
    messageCount?: number;
  };
  text: string;
  senderRole: 'owner' | 'client';
  senderName: string;
}): Promise<DirectThread> {
  const cleanText = params.text.trim().slice(0, 2000);
  const nowIso = new Date().toISOString();
  const ensured = await ensureDirectThreadForCustomer({
    uid: params.thread.uid,
    name: params.thread.name,
    email: params.thread.email,
    phone: params.thread.phone,
  });

  const threadId = ensured.id;
  const messagesPath = `directThreads/${threadId}/messages`;
  const threadPath = `directThreads/${threadId}`;

  try {
    await addDoc(collection(db, 'directThreads', threadId, 'messages'), {
      threadId,
      senderRole: params.senderRole,
      senderName: (params.senderName || 'Participant').trim().slice(0, 120),
      text: cleanText,
      createdAt: nowIso,
    });
  } catch (err) {
    if (err instanceof Error && err.message.toLowerCase().includes('permission')) {
      handleFirestoreError(err, OperationType.CREATE, messagesPath);
    }
    throw err;
  }

  const nextThread: DirectThread = {
    ...ensured,
    updatedAt: nowIso,
    lastMessageAt: nowIso,
    lastMessagePreview: cleanText.slice(0, 140),
    lastMessageSender: params.senderRole,
    unreadByOwnerCount:
      params.senderRole === 'client' ? (ensured.unreadByOwnerCount || 0) + 1 : 0,
    unreadByClientCount:
      params.senderRole === 'owner' ? (ensured.unreadByClientCount || 0) + 1 : 0,
    messageCount: (ensured.messageCount || 0) + 1,
  };

  try {
    await setDoc(doc(db, 'directThreads', threadId), stripUndefinedFields(nextThread), {
      merge: true,
    });
  } catch (err) {
    if (err instanceof Error && err.message.toLowerCase().includes('permission')) {
      handleFirestoreError(err, OperationType.UPDATE, threadPath);
    }
    console.warn('Error updating direct thread metadata:', err);
  }

  return nextThread;
}

export async function markDirectThreadReadInFirestore(
  thread: DirectThread,
  viewerRole: 'owner' | 'client'
): Promise<void> {
  const docPath = `directThreads/${thread.id}`;
  const docRef = doc(db, 'directThreads', thread.id);
  const patch =
    viewerRole === 'owner'
      ? { unreadByOwnerCount: 0, updatedAt: new Date().toISOString() }
      : { unreadByClientCount: 0, updatedAt: new Date().toISOString() };

  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) return;
    await setDoc(docRef, patch, { merge: true });
  } catch (err) {
    if (err instanceof Error && err.message.toLowerCase().includes('permission')) {
      handleFirestoreError(err, OperationType.UPDATE, docPath);
    }
    console.warn('Could not reset unread direct thread counter:', err);
  }
}
