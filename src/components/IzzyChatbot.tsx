import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarCheck,
  ExternalLink,
  HelpCircle,
  Loader2,
  MapPin,
  Navigation,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { type CustomerTabKey } from '../config/siteConfig';
import { type NavigateOptions } from './Header';

const IZZY_AVATAR_URL =
  '/assets/aistudio/Gemini_Generated_Image_b1a8466437115eed_78ebfb63.jpeg';

interface IzzyPlace {
  name?: string;
  url: string;
  reviewSnippets?: string[];
}

interface IzzyMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  places?: IzzyPlace[];
  isError?: boolean;
}

interface IzzyChatbotProps {
  onNavigate: (tab: CustomerTabKey, options?: NavigateOptions) => void;
}

const WELCOME_MESSAGE: IzzyMessage = {
  id: 'izzy-welcome',
  role: 'assistant',
  text:
    "Hi! I'm **Izzy**, your 24/7 NotarEez AI concierge. Ask me anything about **Florida Chapter 117 notary fees**, **valid ID rules**, **NNA Loan Signings**, **mobile travel tiers**, or **Central Florida directions** (courthouses, Clerks of Court, hospitals, or public meeting spots)!",
};

const QUICK_PROMPTS = [
  {
    label: 'Fees & travel rates',
    prompt: 'What are Florida notary statutory fees and mobile travel tiers?',
  },
  {
    label: 'ID requirements',
    prompt: 'What ID do signers need to bring for notarization?',
  },
  {
    label: 'Polk County Clerk directions',
    prompt:
      'Give me directions and location details for the Polk County Clerk of Courts in Bartow, FL.',
  },
  {
    label: 'How mobile dispatch works',
    prompt: 'Where is NotarEez located or do you come to me?',
  },
];

function renderFormattedInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[#F5E2AC]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1 py-0.5 rounded bg-black/40 text-[#EAD196] font-mono text-[11px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function IzzyMessageContent({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={keyPrefix} className="space-y-1 my-1.5 pl-4 list-disc marker:text-[#EAD196]">
        {listItems.map((item, i) => (
          <li key={i} className="leading-relaxed">
            {renderFormattedInline(item)}
          </li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(`list-${idx}`);
      return;
    }

    const bulletMatch = trimmed.match(/^([*\-•]|\d+\.)\s+(.*)$/);
    if (bulletMatch) {
      listItems.push(bulletMatch[2]);
    } else {
      flushList(`list-${idx}`);
      blocks.push(
        <p key={`p-${idx}`} className="leading-relaxed">
          {renderFormattedInline(trimmed)}
        </p>
      );
    }
  });
  flushList('list-end');

  return <div className="space-y-1.5 text-xs sm:text-[13px]">{blocks}</div>;
}

export function IzzyChatbot({ onNavigate }: IzzyChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<IzzyMessage[]>([WELCOME_MESSAGE]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
    }
  }, [isOpen, messages, isSending]);

  const handleToggleLocation = () => {
    if (coords) {
      setCoords(null);
      setLocationNotice(null);
      return;
    }
    if (!navigator.geolocation) {
      setLocationNotice('Location sharing is not supported in this browser.');
      return;
    }
    setIsLocating(true);
    setLocationNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setIsLocating(false);
        setLocationNotice('Using your live location for nearby directions.');
      },
      () => {
        setIsLocating(false);
        setLocationNotice('Could not access GPS. You can still type any Central Florida city or address.');
      },
      { enableHighAccuracy: false, timeout: 7000 }
    );
  };

  const handleResetChat = () => {
    setMessages([WELCOME_MESSAGE]);
    setDraft('');
  };

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || isSending) return;

    const userMsg: IzzyMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: clean,
    };

    const historyForServer = messages
      .filter((m) => m.id !== WELCOME_MESSAGE.id && !m.isError)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setDraft('');
    setIsSending(true);

    try {
      const response = await fetch('/api/izzy-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          history: historyForServer,
          coordinates: coords || undefined,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        reply?: string;
        places?: IzzyPlace[];
        error?: string;
      };

      if (!response.ok || !data.ok || !data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text:
              data.error ||
              'Sorry, I had trouble connecting right now. Please try again or call Georgina at **(407) 864-0625**.',
            isError: true,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `izzy-${Date.now()}`,
            role: 'assistant',
            text: data.reply!,
            places: Array.isArray(data.places) ? data.places : undefined,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text:
            'Network connection issue while reaching Izzy. Please check your connection or call **(407) 864-0625**.',
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(draft);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-3">
      {/* Expanded Izzy AI Chat Panel */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="Chat with Izzy — NotarEez FAQ and Directions Assistant"
          className="w-[calc(100vw-2rem)] sm:w-[400px] h-[min(580px,calc(100vh-6.5rem))] card-midnight-gilded rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden animate-fadeIn"
        >
          {/* Header with Izzy Portrait */}
          <div className="px-4 py-3.5 bg-[#090C12] border-b border-[#C8A45D]/40 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <div className="w-11 h-11 rounded-full p-[2px] bg-gradient-to-br from-[#FFF2C6] via-[#C8A45D] to-[#7D5E24] shadow-md">
                  <img
                    src={IZZY_AVATAR_URL}
                    alt="Izzy, NotarEez AI Concierge"
                    className="w-full h-full rounded-full object-cover object-top"
                  />
                </div>
                <span
                  className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#090C12]"
                  aria-hidden="true"
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="font-slab font-bold text-sm sm:text-base text-[#F5E2AC] tracking-wide truncate">
                    Izzy
                  </h2>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#C8A45D]/20 border border-[#C8A45D]/40 text-[10px] font-bold uppercase tracking-wider text-[#EAD196]">
                    <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                    AI Guide
                  </span>
                </div>
                <p className="text-[11px] text-[#C6CCD6] truncate">
                  NotarEez FAQs &amp; Central FL Directions
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleToggleLocation}
                disabled={isLocating}
                title={
                  coords
                    ? 'Stop sharing live GPS location'
                    : 'Share my location for nearby Central FL directions'
                }
                aria-label="Toggle live location for directions"
                className={`p-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                  coords
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                    : 'bg-white/5 border-[#C8A45D]/30 text-[#EAD196] hover:bg-[#C8A45D]/15'
                }`}
              >
                {isLocating ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Navigation className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={handleResetChat}
                title="Start a new chat"
                aria-label="Reset Izzy chat"
                className="p-2 rounded-lg bg-white/5 border border-[#C8A45D]/30 text-[#C6CCD6] hover:text-[#F5E2AC] hover:bg-[#C8A45D]/15 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Izzy chat"
                className="p-2 rounded-lg bg-white/5 border border-[#C8A45D]/30 text-[#C6CCD6] hover:text-[#F5E2AC] hover:bg-[#C8A45D]/15 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {locationNotice && (
            <div className="px-4 py-1.5 bg-[#11161F] border-b border-[#C8A45D]/25 text-[11px] text-[#EAD196] flex items-center gap-1.5 shrink-0">
              <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{locationNotice}</span>
            </div>
          )}

          {/* Conversation Scroll Area */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-[#0D1119]">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <img
                      src={IZZY_AVATAR_URL}
                      alt="Izzy"
                      className="w-7 h-7 rounded-full object-cover object-top border border-[#C8A45D]/60 shrink-0 mb-0.5"
                    />
                  )}

                  <div
                    className={`max-w-[84%] rounded-2xl px-3.5 py-2.5 shadow-sm ${
                      isUser
                        ? 'bg-gradient-to-br from-[#DFB963] to-[#B58B2E] text-[#120E06] font-medium rounded-br-sm'
                        : msg.isError
                          ? 'bg-rose-950/60 border border-rose-400/50 text-rose-100 rounded-bl-sm'
                          : 'bg-[#171E2B] border border-[#C8A45D]/35 text-[#EEF1F6] rounded-bl-sm'
                    }`}
                  >
                    {isUser ? (
                      <p className="text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap">
                        {msg.text}
                      </p>
                    ) : (
                      <IzzyMessageContent text={msg.text} />
                    )}

                    {/* Grounded Google Maps Place Citations */}
                    {msg.places && msg.places.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-[#C8A45D]/30 space-y-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#EAD196] flex items-center gap-1">
                          <MapPin className="w-3 h-3" aria-hidden="true" />
                          Google Maps Locations &amp; Directions
                        </p>
                        {msg.places.map((place) => (
                          <a
                            key={place.url}
                            href={place.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-[#C8A45D]/40 hover:border-[#F5E2AC] text-xs text-[#F5E2AC] transition-colors"
                          >
                            <span className="truncate font-semibold">
                              {place.name || 'Open in Google Maps'}
                            </span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-end gap-2.5 justify-start">
                <img
                  src={IZZY_AVATAR_URL}
                  alt="Izzy"
                  className="w-7 h-7 rounded-full object-cover object-top border border-[#C8A45D]/60 shrink-0"
                />
                <div className="bg-[#171E2B] border border-[#C8A45D]/35 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs text-[#EAD196] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Izzy is checking details...</span>
                </div>
              </div>
            )}

            {/* Quick Suggested Prompts on Fresh Session */}
            {messages.length === 1 && !isSending && (
              <div className="pt-1 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9BA4B2]">
                  Popular Questions
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => void sendMessage(q.prompt)}
                      className="text-left px-3 py-2 rounded-lg bg-[#151C28] hover:bg-[#1E2738] border border-[#C8A45D]/35 hover:border-[#F5E2AC]/70 text-xs font-medium text-[#F5E2AC] transition-colors cursor-pointer"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Quick Action Strip */}
          <div className="px-3 py-2 bg-[#11161F] border-t border-[#C8A45D]/25 flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onNavigate('book-now');
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#C8A45D]/15 hover:bg-[#C8A45D]/25 border border-[#C8A45D]/40 text-[11px] font-bold text-[#F5E2AC] transition-colors cursor-pointer"
            >
              <CalendarCheck className="w-3 h-3" aria-hidden="true" />
              <span>Book Online</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onNavigate('service-area');
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-[#C8A45D]/30 text-[11px] font-semibold text-[#CFD5DF] transition-colors cursor-pointer"
            >
              <MapPin className="w-3 h-3 text-[#EAD196]" aria-hidden="true" />
              <span>Travel Map</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onNavigate('faq');
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-[#C8A45D]/30 text-[11px] font-semibold text-[#CFD5DF] transition-colors cursor-pointer"
            >
              <HelpCircle className="w-3 h-3 text-[#EAD196]" aria-hidden="true" />
              <span>All FAQs</span>
            </button>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-[#090C12] border-t border-[#C8A45D]/40 flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask Izzy about fees, IDs, or directions..."
              disabled={isSending}
              maxLength={1500}
              className="input-midnight flex-1 px-3.5 py-2.5 text-xs sm:text-sm min-h-[42px]"
            />
            <button
              type="submit"
              disabled={isSending || !draft.trim()}
              aria-label="Send message to Izzy"
              className="btn-gilded-gold p-2.5 min-h-[42px] min-w-[42px] flex items-center justify-center shrink-0"
            >
              {isSending ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </form>
        </section>
      )}

      {/* Floating 3D Obsidian & 24k Gold Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Minimize Izzy AI assistant' : 'Ask Izzy AI for FAQs and Directions'}
        className="group flex items-center gap-3 pl-2 pr-4 py-2 rounded-full bg-[#0F131B] hover:bg-[#171E2B] border-2 border-[#D4B46A] shadow-[0_12px_30px_rgba(0,0,0,0.55),0_0_20px_rgba(200,164,93,0.28)] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
      >
        <span className="relative w-11 h-11 rounded-full p-[2px] bg-gradient-to-br from-[#FFF2C6] via-[#C8A45D] to-[#7D5E24] shrink-0">
          <img
            src={IZZY_AVATAR_URL}
            alt="Izzy AI Concierge"
            className="w-full h-full rounded-full object-cover object-top"
          />
          <span
            className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#0F131B]"
            aria-hidden="true"
          />
        </span>

        <span className="text-left">
          <span className="block font-slab font-bold text-xs sm:text-sm text-[#F5E2AC] tracking-wide leading-tight">
            {isOpen ? 'Close Izzy' : 'Ask Izzy'}
          </span>
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#C6CCD6] leading-tight mt-0.5">
            FAQs &amp; Directions
          </span>
        </span>
      </button>
    </div>
  );
}

export default IzzyChatbot;
