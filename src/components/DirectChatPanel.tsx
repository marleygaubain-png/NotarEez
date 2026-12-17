import React, { useEffect, useRef, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { Loader2, MessageSquare, Send, ShieldCheck } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { DirectMessage, DirectThread } from '../types';

interface DirectChatPanelProps {
  thread: DirectThread;
  viewerRole: 'owner' | 'client';
  senderName: string;
  onSendMessage: (
    thread: DirectThread,
    text: string,
    senderRole: 'owner' | 'client',
    senderName: string
  ) => Promise<void>;
  onMarkRead?: (thread: DirectThread, viewerRole: 'owner' | 'client') => void;
  heightClassName?: string;
}

const OWNER_QUICK_REPLIES = [
  'On my way — see you shortly!',
  'Please have your valid government photo ID & unsigned documents ready.',
  'I have arrived at your location.',
  'Thank you for reaching out! Let me confirm availability & send your quote shortly.',
];

function formatDateHeading(iso: string): string {
  try {
    const d = new Date(iso);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function formatMessageTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const DirectChatPanel: React.FC<DirectChatPanelProps> = ({
  thread,
  viewerRole,
  senderName,
  onSendMessage,
  onMarkRead,
  heightClassName = 'h-[420px] sm:h-[480px]',
}) => {
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const onMarkReadRef = useRef(onMarkRead);
  onMarkReadRef.current = onMarkRead;
  const threadRef = useRef(thread);
  threadRef.current = thread;

  useEffect(() => {
    setLoading(true);
    setError(null);

    const path = `directThreads/${thread.id}/messages`;
    const messagesRef = collection(db, 'directThreads', thread.id, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'), limit(500));

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const loaded: DirectMessage[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            threadId: thread.id,
            senderRole: data.senderRole === 'owner' ? 'owner' : 'client',
            senderName:
              typeof data.senderName === 'string' && data.senderName.trim()
                ? data.senderName
                : 'Participant',
            text: typeof data.text === 'string' ? data.text : '',
            createdAt:
              typeof data.createdAt === 'string'
                ? data.createdAt
                : new Date().toISOString(),
          };
        });
        setMessages(loaded);
        setLoading(false);
      },
      (err) => {
        console.error('Error listening to direct chat:', err);
        setError('Unable to sync messages right now. Retrying automatically...');
        setLoading(false);
        if (err instanceof Error && err.message.toLowerCase().includes('permission')) {
          try {
            handleFirestoreError(err, OperationType.LIST, path);
          } catch {
            // Logged structured context cleanly without crashing UI
          }
        }
      }
    );

    return () => unsub();
  }, [thread.id]);

  const unreadCount =
    viewerRole === 'owner'
      ? thread.unreadByOwnerCount || 0
      : thread.unreadByClientCount || 0;

  useEffect(() => {
    if (unreadCount > 0 && onMarkReadRef.current) {
      onMarkReadRef.current(threadRef.current, viewerRole);
    }
  }, [thread.id, unreadCount, viewerRole]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length, thread.id]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError(null);
    try {
      await onSendMessage(thread, trimmed, viewerRole, senderName);
      setDraft('');
    } catch (err) {
      console.error('Error sending direct message:', err);
      setError('Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col rounded-2xl border border-[#C8A45D]/50 bg-[#0D1119] overflow-hidden shadow-xl">
      {/* Persistent Conversation Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 bg-[#141A26] border-b border-[#C8A45D]/30">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-[#1E1A11] border border-[#C8A45D]/50 flex items-center justify-center shrink-0">
            <MessageSquare className="w-4 h-4 text-[#F3D98B]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-slab font-bold text-sm text-[#F5E2AC] truncate">
              {viewerRole === 'owner'
                ? thread.customerName
                : 'Georgina Aubain · NotarEez Signing Services'}
            </p>
            <p className="text-[11px] text-[#B8C2D4] truncate">
              {viewerRole === 'owner'
                ? `${thread.customerEmail}${thread.customerPhone ? ` · ${thread.customerPhone}` : ''}`
                : 'Direct 1-on-1 Conversation · Full History Saved'}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0E1824] border border-[#C8A45D]/35 text-[10px] font-bold uppercase tracking-wider text-[#EAD196] shrink-0">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          Persistent Thread
        </span>
      </div>

      {/* Full Chronological Message Stream */}
      <div
        ref={listRef}
        className={`overflow-y-auto px-4 sm:px-5 py-4 space-y-3 ${heightClassName}`}
      >
        {loading ? (
          <div className="flex items-center justify-center h-full text-xs text-[#C6CCD6] gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#F3D98B]" />
            <span>Loading full conversation history...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4 py-8">
            <MessageSquare className="w-8 h-8 text-[#F3D98B]/50 mb-2.5" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#F5E2AC]">
              Start Your Direct Conversation
            </p>
            <p className="text-xs text-[#C6CCD6] max-w-md mt-1 leading-relaxed">
              {viewerRole === 'owner'
                ? `Send a direct message to ${thread.customerName}. Every message stays saved here permanently across all quotes and appointments.`
                : 'Have a question about documents, availability, travel fees, or gate codes? Message Georgina directly here — your conversation never disappears.'}
            </p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMine = msg.senderRole === viewerRole;
            const currentDateLabel = formatDateHeading(msg.createdAt);
            const prevDateLabel =
              idx > 0 ? formatDateHeading(messages[idx - 1].createdAt) : null;
            const showDateDivider = currentDateLabel && currentDateLabel !== prevDateLabel;

            return (
              <React.Fragment key={msg.id}>
                {showDateDivider && (
                  <div className="flex items-center gap-3 my-2">
                    <div className="h-px flex-1 bg-[#252E42]" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#9BA6BC] px-2">
                      {currentDateLabel}
                    </span>
                    <div className="h-px flex-1 bg-[#252E42]" />
                  </div>
                )}
                <div className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                  <div className="flex items-center gap-1.5 mb-1 px-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#C6CCD6]">
                      {isMine ? 'You' : msg.senderName}
                    </span>
                    <span className="text-[10px] text-[#9BA4B2]">
                      {formatMessageTime(msg.createdAt)}
                    </span>
                  </div>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words ${
                      isMine
                        ? 'bg-primary text-on-primary font-medium rounded-br-sm shadow-md'
                        : 'bg-[#1A2131] text-[#F7F4EC] border border-[#C8A45D]/40 rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
      </div>

      {/* Owner 1-tap quick replies */}
      {viewerRole === 'owner' && (
        <div className="px-3.5 py-2.5 bg-[#111622] border-t border-[#252E42] flex flex-wrap gap-1.5">
          {OWNER_QUICK_REPLIES.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setDraft(preset)}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-[#1A2131] hover:bg-[#242D42] text-[#F3D98B] border border-[#C8A45D]/35 transition-colors cursor-pointer text-left"
            >
              {preset}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="px-4 py-2 bg-error-surface text-error text-xs border-t border-error-border">
          {error}
        </div>
      )}

      {/* High-Contrast Message Composer */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2.5 p-3 bg-[#141A26] border-t border-[#C8A45D]/30"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            viewerRole === 'owner'
              ? `Message ${thread.customerName}...`
              : 'Type a direct message to Georgina...'
          }
          maxLength={2000}
          className="input-midnight flex-1 bg-[#101622] text-white caret-[#F3D98B] placeholder:text-[#A3ADBF] text-xs sm:text-sm px-3.5 py-2.5 min-h-[44px] border border-[#D4B46A]/60 focus:border-[#F5E2AC]"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          className="btn-enamel-red px-4 py-2.5 rounded-xl text-xs font-condensed font-bold uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0 min-h-[44px]"
        >
          {sending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          <span>Send</span>
        </button>
      </form>
    </div>
  );
};
