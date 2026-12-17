import React, { useEffect, useState } from 'react';
import type { ClientUserProfile, ContactInquiry } from '../types';
import {
  Bell,
  CheckCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import ContactQRCode from './ContactQRCode';
import {
  formatAuthErrorMessage,
  registerClientWithPassword,
  sendClientPasswordReset,
  signInClientWithGoogle,
  signInClientWithPassword,
} from '../services/clientAuthService';
import {
  getWebsitePushPermission,
  isWebsitePushSupported,
  requestWebsitePushPermission,
} from '../utils/pushNotifications';

interface ContactSectionProps {
  onInquiryCreated: (inq: ContactInquiry) => void | Promise<void>;
  currentUser: ClientUserProfile | null;
  onAuthSuccess?: (profile: ClientUserProfile) => void;
  onSignOut?: () => Promise<void>;
  onOpenClientPortal?: () => void;
}

export default function ContactSection({
  onInquiryCreated,
  currentUser,
  onAuthSuccess,
  onSignOut,
  onOpenClientPortal,
}: ContactSectionProps) {
  const [authMode, setAuthMode] = useState<'register' | 'signin'>('register');
  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [pushPerm, setPushPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getWebsitePushPermission()
  );
  const [enablePushChecked, setEnablePushChecked] = useState(
    () => getWebsitePushPermission() === 'granted'
  );

  useEffect(() => {
    if (currentUser) {
      setName((prev) => prev || currentUser.name || '');
      setEmail(currentUser.email || '');
      setPhone((prev) => prev || currentUser.phone || '');
    }
  }, [currentUser]);

  const handleEnablePush = async () => {
    const res = await requestWebsitePushPermission();
    setPushPerm(res);
    setEnablePushChecked(res === 'granted');
  };

  const handleForgotPassword = async () => {
    setAuthError(null);
    setResetMessage(null);
    if (!email.trim()) {
      setAuthError('Enter your email address above first to receive a password reset email.');
      return;
    }
    try {
      await sendClientPasswordReset(email);
      setResetMessage(`Password reset email sent to ${email.trim()}.`);
    } catch (err) {
      const parsed = formatAuthErrorMessage(err);
      setAuthError(parsed.message);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthErrorCode(null);
    setSubmitting(true);
    try {
      const { profile } = await signInClientWithGoogle();
      onAuthSuccess?.(profile);
    } catch (err) {
      const parsed = formatAuthErrorMessage(err);
      setAuthError(parsed.message);
      setAuthErrorCode(parsed.code || null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthErrorCode(null);
    setResetMessage(null);

    if (email.trim() === '' || message.trim() === '') return;
    if ((currentUser || authMode === 'register') && name.trim() === '') {
      setAuthError('Please enter your full name.');
      return;
    }

    setSubmitting(true);
    try {
      let activeUserId = currentUser?.uid;
      let activeName = (name || currentUser?.name || '').trim();
      let activeEmail = (currentUser?.email || email).trim();

      if (!currentUser) {
        if (authMode === 'register') {
          if (password.length < 6) {
            setAuthError('Please choose a password with at least 6 characters.');
            setSubmitting(false);
            return;
          }
          if (password !== confirmPassword) {
            setAuthError('Passwords do not match. Please re-enter to confirm.');
            setSubmitting(false);
            return;
          }
          const { profile } = await registerClientWithPassword({
            name: activeName,
            email: activeEmail,
            password,
            phone: phone.trim() || undefined,
          });
          activeUserId = profile.uid;
          activeName = profile.name;
          activeEmail = profile.email;
          onAuthSuccess?.(profile);
        } else {
          if (!password) {
            setAuthError('Please enter your account password to sign in.');
            setSubmitting(false);
            return;
          }
          const { profile } = await signInClientWithPassword({
            email: activeEmail,
            password,
          });
          activeUserId = profile.uid;
          activeName = name.trim() || profile.name;
          activeEmail = profile.email;
          onAuthSuccess?.(profile);
        }
      }

      if (enablePushChecked && isWebsitePushSupported() && pushPerm === 'default') {
        const res = await requestWebsitePushPermission();
        setPushPerm(res);
      }

      const newInquiry: ContactInquiry = {
        id: 'INQ-' + Math.floor(100000 + Math.random() * 900000),
        userId: activeUserId,
        name: activeName || 'Client',
        email: activeEmail,
        phone: phone.trim(),
        message: message.trim(),
        createdAt: new Date().toISOString(),
        unreadByOwnerCount: 0,
        unreadByClientCount: 0,
      };

      await onInquiryCreated(newInquiry);
      setSubmitted(true);
      setPassword('');
      setConfirmPassword('');
      setMessage('');
    } catch (err) {
      const parsed = formatAuthErrorMessage(err);
      setAuthError(parsed.message);
      setAuthErrorCode(parsed.code || null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact-section" className="tab-panel-active bg-background text-text-primary">
      {/* Executive Obsidian Header Band */}
      <div className="hero-bg text-on-secondary py-14 px-4 md:px-8 border-b border-primary/40">
        <div className="max-w-6xl mx-auto text-center">
          <span className="text-primary-light text-xs font-semibold uppercase tracking-[0.2em] block mb-2">
            Connect With Georgina
          </span>
          <h2 className="font-slab heading-gold-foil text-3xl sm:text-5xl font-bold [text-wrap:balance]">
            Let's Get It Done
          </h2>
          <div className="divider-art-deco max-w-xs mx-auto mt-4" />
        </div>
      </div>
      <div className="chrome-divider" />

      {/* Content Grid on Warm Parchment */}
      <div className="max-w-6xl mx-auto py-14 md:py-20 px-4 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Contact Details & QR card - Obsidian Enamel Panel (5 Cols) */}
          <div className="lg:col-span-5 card-navy-enamel rounded-2xl p-7 sm:p-8 flex flex-col justify-between text-on-secondary">
            <div className="space-y-6">
              <div>
                <span className="text-[#EAD196] text-[11px] font-semibold uppercase tracking-[0.18em] block">
                  NotarEez Signing Services
                </span>
                <h3 className="font-display text-2xl text-[#F7F4EC] font-bold mt-1">
                  Quick Contact
                </h3>
                <p className="text-xs sm:text-sm text-[#C6CCD6] mt-1.5 leading-relaxed">
                  All quotes, status updates, and direct messages are delivered via{' '}
                  <strong className="text-[#F5E2AC]">email and website push notifications</strong> —
                  with zero mobile/SMS verification required.
                </p>
              </div>

              <div className="space-y-3">
                <a
                  href="mailto:notareezsigning@gmail.com"
                  className="flex items-center gap-4 p-3.5 rounded-lg bg-[#11161F]/70 border border-[#C8A45D]/35 hover:border-[#EAD196] hover:bg-[#C8A45D]/15 transition-colors group min-h-[60px]"
                >
                  <span className="p-2.5 bg-[#C8A45D]/15 border border-[#C8A45D]/35 text-[#F5E2AC] rounded-md shrink-0">
                    <Mail className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <span className="text-[10px] text-[#B8C0CC] uppercase tracking-wider font-semibold block">
                      Email Communication
                    </span>
                    <span className="text-sm font-semibold text-[#F7F4EC] group-hover:text-[#F5E2AC] transition-colors break-all">
                      notareezsigning@gmail.com
                    </span>
                  </div>
                </a>

                <a
                  href="tel:4078640625"
                  className="flex items-center gap-4 p-3.5 rounded-lg bg-[#11161F]/70 border border-[#C8A45D]/35 hover:border-[#EAD196] hover:bg-[#C8A45D]/15 transition-colors group min-h-[60px]"
                >
                  <span className="p-2.5 bg-[#C8A45D]/15 border border-[#C8A45D]/35 text-[#F5E2AC] rounded-md shrink-0">
                    <Phone className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="text-[10px] text-[#B8C0CC] uppercase tracking-wider font-semibold block">
                      Direct Line (Optional Urgent Calls)
                    </span>
                    <span className="text-sm font-mono font-bold text-[#F7F4EC] group-hover:text-[#F5E2AC] transition-colors">
                      407-864-0625
                    </span>
                  </div>
                </a>

                <div className="flex items-center gap-4 p-3.5 rounded-lg bg-[#11161F]/50 border border-[#C8A45D]/25">
                  <span className="p-2.5 bg-[#C8A45D]/15 border border-[#C8A45D]/35 text-[#F5E2AC] rounded-md shrink-0">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="text-[10px] text-[#B8C0CC] uppercase tracking-wider font-semibold block">
                      Serving Areas
                    </span>
                    <span className="text-sm font-semibold text-[#F5E2AC]">
                      Orlando &amp; Central Florida
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[#C8A45D]/25 flex justify-center">
              <ContactQRCode />
            </div>
          </div>

          {/* Contact Form card - 3D Embossed Certificate Panel (7 Cols) */}
          <div className="lg:col-span-7 card-chrome-enamel-featured rounded-2xl p-7 sm:p-9 flex flex-col justify-between">
            <div>
              <h3 className="font-display text-2xl text-[#11161F] font-bold mb-2">
                Send an Inquiry &amp; Set Up Client Login
              </h3>
              <p className="text-sm text-[#4A5360] mb-5 leading-relaxed">
                Create a quick password below (or sign in) so you can message Georgina directly
                and receive updates by <strong>email</strong> and{' '}
                <strong>website push notifications</strong>.
              </p>

              {submitted ? (
                <div className="p-8 sm:p-10 rounded-xl bg-[#FAF4E6] border border-[#C8A45D] text-center space-y-4 animate-fadeIn">
                  <div className="w-12 h-12 rounded-full bg-[#11161F] border border-[#C8A45D] text-[#F5E2AC] flex items-center justify-center mx-auto">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <h4 className="font-display font-bold text-[#11161F] text-lg">
                    Inquiry Sent &amp; Client Account Ready
                  </h4>
                  <p className="text-sm text-[#3A424E] max-w-md mx-auto leading-relaxed">
                    Your inquiry is in Georgina&apos;s queue and confirmation was sent to your
                    email. You are signed in and can chat directly inside your Client Portal.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    {onOpenClientPortal && (
                      <button
                        type="button"
                        onClick={() => {
                          setSubmitted(false);
                          onOpenClientPortal();
                        }}
                        className="btn-enamel-red px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>Open Client Portal &amp; Live Chat</span>
                      </button>
                    )}
                    {isWebsitePushSupported() && pushPerm !== 'granted' && (
                      <button
                        type="button"
                        onClick={handleEnablePush}
                        className="btn-enamel-navy px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-primary-light inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Bell className="w-4 h-4" />
                        <span>Enable Website Push Alerts</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="text-xs font-semibold text-[#5C6470] hover:text-[#11161F] underline cursor-pointer"
                    >
                      Send Another Message
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Account Status or Create/Sign-In Selector */}
                  {currentUser ? (
                    <div className="p-3.5 rounded-xl bg-[#11161F] text-[#F7F4EC] border border-[#C8A45D]/50 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <UserCheck className="w-4 h-4 text-[#F5E2AC] shrink-0" />
                        <div className="text-xs">
                          <span className="font-bold text-[#F5E2AC] block">
                            Signed in as {currentUser.name}
                          </span>
                          <span className="text-[#B8C0CC]">{currentUser.email}</span>
                        </div>
                      </div>
                      {onSignOut && (
                        <button
                          type="button"
                          onClick={onSignOut}
                          className="text-[11px] font-bold uppercase tracking-wider text-[#F5E2AC] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Switch Account</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#EFE9DA] border border-[#C8A45D]/40">
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('register');
                            setAuthError(null);
                            setAuthErrorCode(null);
                          }}
                          className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            authMode === 'register'
                              ? 'bg-[#11161F] text-[#F5E2AC] shadow-sm'
                              : 'text-[#4A5360] hover:text-[#11161F]'
                          }`}
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Create Login &amp; Send</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('signin');
                            setAuthError(null);
                            setAuthErrorCode(null);
                          }}
                          className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            authMode === 'signin'
                              ? 'bg-[#11161F] text-[#F5E2AC] shadow-sm'
                              : 'text-[#4A5360] hover:text-[#11161F]'
                          }`}
                        >
                          <LogIn className="w-3.5 h-3.5" />
                          <span>Returning Client Sign In</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(currentUser || authMode === 'register') && (
                      <div>
                        <label className="block text-xs text-[#1E242B] mb-1.5 font-semibold uppercase tracking-wider">
                          Your Name
                        </label>
                        <input
                          type="text"
                          required={Boolean(currentUser || authMode === 'register')}
                          placeholder="Jane Doe"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="input-vellum w-full px-4 py-2.5 text-sm min-h-[46px]"
                        />
                      </div>
                    )}
                    <div className={!currentUser && authMode === 'signin' ? 'sm:col-span-2' : ''}>
                      <label className="block text-xs text-[#1E242B] mb-1.5 font-semibold uppercase tracking-wider">
                        Email Address (Your Login ID)
                      </label>
                      <input
                        type="email"
                        required
                        readOnly={Boolean(currentUser)}
                        placeholder="janedoe@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`input-vellum w-full px-4 py-2.5 text-sm min-h-[46px] ${
                          currentUser ? 'opacity-80 cursor-not-allowed' : ''
                        }`}
                      />
                    </div>
                  </div>

                  {/* Password setup / sign-in fields */}
                  {!currentUser && (
                    <div className="p-4 rounded-xl bg-[#FAF4E6]/80 border border-[#C8A45D]/45 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#6E521F] inline-flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5" />
                          {authMode === 'register'
                            ? 'Set Up Account Password (For Communication)'
                            : 'Enter Your Account Password'}
                        </span>
                        {authMode === 'signin' && (
                          <button
                            type="button"
                            onClick={handleForgotPassword}
                            className="text-[11px] font-bold text-[#6E521F] hover:underline cursor-pointer"
                          >
                            Forgot Password?
                          </button>
                        )}
                      </div>

                      <div
                        className={`grid grid-cols-1 ${
                          authMode === 'register' ? 'sm:grid-cols-2' : ''
                        } gap-3`}
                      >
                        <div className="relative">
                          <label className="block text-[11px] text-[#3A424E] mb-1 font-semibold">
                            Password (min. 6 characters)
                          </label>
                          <div className="relative">
                            <input
                              type={showPassword ? 'text' : 'password'}
                              required
                              minLength={6}
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="••••••••"
                              className="input-vellum w-full pl-3.5 pr-10 py-2.5 text-sm min-h-[44px]"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((s) => !s)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#5C6470] hover:text-[#11161F] cursor-pointer"
                            >
                              {showPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {authMode === 'register' && (
                          <div>
                            <label className="block text-[11px] text-[#3A424E] mb-1 font-semibold">
                              Confirm Password
                            </label>
                            <input
                              type={showPassword ? 'text' : 'password'}
                              required
                              minLength={6}
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              placeholder="••••••••"
                              className="input-vellum w-full px-3.5 py-2.5 text-sm min-h-[44px]"
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#5C6470]">
                        <span>Or sign in instantly without typing a password:</span>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={handleGoogleSignIn}
                          className="px-3 py-1.5 rounded-lg bg-white border border-[#C8A45D]/50 text-[#11161F] font-bold hover:bg-[#FAF8F3] transition-colors cursor-pointer"
                        >
                          Continue with Google
                        </button>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs text-[#1E242B] mb-1.5 font-semibold uppercase tracking-wider">
                      Phone Number (Optional — No Verification Needed)
                    </label>
                    <input
                      type="tel"
                      placeholder="(407) 555-0199"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="input-vellum w-full px-4 py-2.5 text-sm min-h-[46px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#1E242B] mb-1.5 font-semibold uppercase tracking-wider">
                      Your Message
                    </label>
                    <textarea
                      rows={4}
                      required
                      placeholder="Hello! I need an acknowledgment signed for an estate deed at my office tomorrow at 2:00 PM. Please advise on travel fees."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="input-vellum w-full p-3.5 text-sm resize-none"
                    ></textarea>
                  </div>

                  {isWebsitePushSupported() && pushPerm !== 'denied' && (
                    <label className="flex items-center gap-2.5 text-xs text-[#3A424E] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={enablePushChecked}
                        onChange={async (e) => {
                          const checked = e.target.checked;
                          setEnablePushChecked(checked);
                          if (checked && pushPerm === 'default') {
                            const res = await requestWebsitePushPermission();
                            setPushPerm(res);
                          }
                        }}
                        className="rounded border-[#C8A45D] accent-[#B58B2E] w-4 h-4"
                      />
                      <span>
                        Notify me with <strong>website push notifications</strong> when Georgina
                        replies or sends a quote
                      </span>
                    </label>
                  )}

                  {authError && (
                    <div className="p-3 rounded-xl bg-error-surface border border-error-border text-xs text-error space-y-1.5">
                      <p className="font-semibold">{authError}</p>
                      {authErrorCode === 'auth/email-already-in-use' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('signin');
                            setAuthError(null);
                            setAuthErrorCode(null);
                          }}
                          className="font-bold underline cursor-pointer"
                        >
                          Switch to Returning Client Sign In →
                        </button>
                      )}
                    </div>
                  )}

                  {resetMessage && (
                    <div className="p-3 rounded-xl bg-success-surface border border-success-border text-xs text-success font-semibold">
                      {resetMessage}
                    </div>
                  )}

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-enamel-red w-full py-3.5 rounded-xl text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2 min-h-[46px] cursor-pointer disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Setting Up Account &amp; Sending...</span>
                        </>
                      ) : (
                        <>
                          <span>
                            {currentUser
                              ? 'Submit Inquiry'
                              : authMode === 'register'
                                ? 'Create Account & Submit Inquiry'
                                : 'Sign In & Submit Inquiry'}
                          </span>
                          <Send className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-[#C8A45D]/25 text-xs text-[#5C6470] text-center">
              Florida Notary Public services follow Chapter 117 statutes to safeguard all parties
              against fraudulent transactions.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
