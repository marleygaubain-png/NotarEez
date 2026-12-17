import React, { useEffect, useRef, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { Loader2, MessageSquare, Send } from 'lucide-react';
import { db } from '../lib/firebase';
import { BookingChatMessage } from '../types';

interface InquiryChatPanelProps {
  inquiryId: string;
  clientName: string;
  viewerRole: 'owner' | 'client';
  senderName: string;
  unreadCount?: number;
  onSendMessage: (
    inquiryId: string,
    text: string,
    senderRole: 'owner' | 'client',
    senderName: string
  ) => Promise<void>;
  onMarkRead?: (inquiryId: string, viewerRole: 'owner' | 'client') => void;
  compact?: boolean;
}

const OWNER_QUICK_INQUIRY_REPLIES = [
  'Thank you for your inquiry! Let me confirm mileage and availability shortly.',
  'I am available for your requested date & time — sending a formal quote now.',
  'Please reply here with your street address so I can calculate the exact travel fee.',
];

export const InquiryChatPanel: React.FC<InquiryChatPanelProps> = ({
  inquiryId,
  clientName,
  viewerRole,
  senderName,
  unreadCount = 0,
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

    const messagesRef = collection(db, 'inquiries', inquiryId, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const loaded: BookingChatMessage[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            bookingId: inquiryId,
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
        console.error('Error listening to inquiry chat:', err);
        setError('Unable to load live messages right now.');
        setLoading(false);
      }
    );

    return () => unsub();
  }, [inquiryId]);

  useEffect(() => {
    if (unreadCount > 0 && onMarkRead) {
      onMarkRead(inquiryId, viewerRole);
    }
  }, [inquiryId, unreadCount, viewerRole, onMarkRead]);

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
      await onSendMessage(inquiryId, trimmed, viewerRole, senderName);
      setDraft('');
    } catch (err) {
      console.error('Error sending inquiry message:', err);
      setError('Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const formatMessageTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <div className="flex flex-col rounded-xl border border-border-strong/50 bg-[#0D1119] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#141A26] border-b border-border/30">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-primary" />
          <span className="font-condensed uppercase tracking-wider text-xs font-bold text-primary">
            Inquiry Thread &bull; #{inquiryId}
          </span>
        </div>
        <span className="text-[11px] text-text-secondary">
          {viewerRole === 'owner' ? clientName : 'Georgina (NotarEez)'}
        </span>
      </div>

      <div
        ref={listRef}
        className={`overflow-y-auto px-3.5 py-3 space-y-3 ${
          compact ? 'max-h-56 min-h-[140px]' : 'max-h-80 min-h-[200px]'
        }`}
      >
        {loading ? (
          <div className="flex items-center justify-center py-6 text-xs text-text-secondary gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            Syncing inquiry messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-6 px-4">
            <MessageSquare className="w-6 h-6 text-primary/40 mx-auto mb-1.5" />
            <p className="text-xs text-text-secondary">
              {viewerRole === 'owner'
                ? 'Reply directly to this client inquiry (updates email & push notifications).'
                : 'No replies yet. Send any follow-up questions to Georgina here.'}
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
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words ${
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

      {viewerRole === 'owner' && (
        <div className="px-3 py-2 bg-[#111622] border-t border-border/20 flex flex-wrap gap-1.5">
          {OWNER_QUICK_INQUIRY_REPLIES.map((preset) => (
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

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 p-2.5 bg-[#141A26] border-t border-border/30"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            viewerRole === 'owner' ? `Reply to ${clientName}...` : 'Reply to Georgina...'
          }
          maxLength={600}
          className="flex-1 bg-[#0B0E14] text-text-primary placeholder:text-text-secondary/60 text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-border-strong/50 focus:outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          className="btn-enamel-red px-4 py-2.5 rounded-lg text-xs font-condensed font-bold uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0"
        >
          {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          Send
        </button>
      </form>
    </div>
  );
};
