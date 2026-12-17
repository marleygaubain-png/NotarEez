import React, { useEffect, useRef, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { Loader2, MessageSquare, Send } from 'lucide-react';
import { db } from '../lib/firebase';
import { Booking, BookingChatMessage } from '../types';

interface BookingChatPanelProps {
  booking: Booking;
  viewerRole: 'owner' | 'client';
  senderName: string;
  onSendMessage: (
    booking: Booking,
    text: string,
    senderRole: 'owner' | 'client',
    senderName: string
  ) => Promise<void>;
  onMarkRead?: (bookingId: string, viewerRole: 'owner' | 'client') => void;
  compact?: boolean;
}

const OWNER_QUICK_REPLIES = [
  'On my way — see you shortly!',
  'Please have your valid government photo ID & unsigned documents ready.',
  'I have arrived at your location.',
];

export const BookingChatPanel: React.FC<BookingChatPanelProps> = ({
  booking,
  viewerRole,
  senderName,
  onSendMessage,
  onMarkRead,
  compact = false,
}) => {
  const [messages, setMessages] = useState<BookingChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);

    const messagesRef = collection(db, 'bookings', booking.id, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const loaded: BookingChatMessage[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            bookingId: booking.id,
            senderRole: data.senderRole === 'owner' ? 'owner' : 'client',
            senderName: typeof data.senderName === 'string' ? data.senderName : 'Participant',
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
        console.error('Error listening to booking chat:', err);
        setError('Unable to load live messages right now.');
        setLoading(false);
      }
    );

    return () => unsub();
  }, [booking.id]);

  // Mark thread as read whenever the viewer opens it or receives new unread items
  useEffect(() => {
    const unreadCount =
      viewerRole === 'owner'
        ? booking.unreadByOwnerCount || 0
        : booking.unreadByClientCount || 0;
    if (unreadCount > 0 && onMarkRead) {
      onMarkRead(booking.id, viewerRole);
    }
  }, [
    booking.id,
    booking.unreadByOwnerCount,
    booking.unreadByClientCount,
    viewerRole,
    onMarkRead,
  ]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError(null);
    try {
      await onSendMessage(booking, trimmed, viewerRole, senderName);
      setDraft('');
    } catch (err) {
      console.error('Error sending message:', err);
      setError('Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const formatMessageTime = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <div className="flex flex-col rounded-xl border border-border-strong/50 bg-[#0D1119] overflow-hidden">
      {/* Header strip */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#141A26] border-b border-border/30">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-primary" />
          <span className="font-condensed uppercase tracking-wider text-xs font-bold text-primary">
            Live 2-Way Thread &bull; #{booking.id}
          </span>
        </div>
        <span className="text-[11px] text-text-secondary">
          {viewerRole === 'owner' ? booking.clientName : 'Georgina (NotarEez)'}
        </span>
      </div>

      {/* Message stream */}
      <div
        ref={listRef}
        className={`overflow-y-auto px-3.5 py-3 space-y-3 ${
          compact ? 'max-h-60 min-h-[160px]' : 'max-h-[380px] min-h-[240px]'
        }`}
      >
        {loading ? (
          <div className="flex items-center justify-center py-8 text-xs text-text-secondary gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            Syncing live messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-8 px-4">
            <MessageSquare className="w-7 h-7 text-primary/40 mx-auto mb-2" />
            <p className="text-xs text-text-secondary">
              {viewerRole === 'owner'
                ? 'No messages yet. Send a quick update or arrival note to your client.'
                : 'No messages yet. Need to share gate codes, room numbers, or a quick question? Send a note to Georgina here.'}
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderRole === viewerRole;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 mb-1 px-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                    {isMine ? 'You' : msg.senderName}
                  </span>
                  <span className="text-[10px] text-text-secondary/70">
                    {formatMessageTime(msg.createdAt)}
                  </span>
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words ${
                    isMine
                      ? 'bg-primary text-on-primary font-medium rounded-br-sm shadow-md'
                      : 'bg-[#1A2131] text-text-primary border border-border-strong/40 rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Owner 1-tap quick replies */}
      {viewerRole === 'owner' && (
        <div className="px-3 py-2 bg-[#111622] border-t border-border/20 flex flex-wrap gap-1.5">
          {OWNER_QUICK_REPLIES.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setDraft(preset)}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-[#1A2131] hover:bg-[#242D42] text-primary border border-border-strong/40 transition-colors cursor-pointer text-left"
            >
              {preset}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="px-3.5 py-1.5 bg-error-surface text-error text-xs border-t border-error-border">
          {error}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 p-2.5 bg-[#141A26] border-t border-border/30"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            viewerRole === 'owner'
              ? `Message ${booking.clientName}...`
              : 'Type a message to Georgina...'
          }
          maxLength={600}
          className="flex-1 bg-[#0B0E14] text-text-primary placeholder:text-text-secondary/60 text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-border-strong/50 focus:outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          className="btn-enamel-red px-4 py-2.5 rounded-lg text-xs font-condensed font-bold uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0"
        >
          {sending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          Send
        </button>
      </form>
    </div>
  );
};
