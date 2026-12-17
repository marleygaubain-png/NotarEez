/**
 * Unified Server-Side Resend Transactional Email Engine
 * Shared by both AI Studio Express (`server.ts`) and Vercel Serverless (`api/send-email.ts`).
 *
 * Security & Reliability:
 * - Strictly escapes all dynamic user fields with `escapeHtml()` before embedding in HTML.
 * - Strictly `await`s `fetch('https://api.resend.com/emails', ...)` for Vercel serverless safety.
 * - Falls back cleanly to `simulated_dev` when `RESEND_API_KEY` is unset in preview/dev mode.
 * - Enforces a 30-second per-booking/per-sender cooldown on `chat_message` emails to protect quota.
 */

export type ServerEmailEventType =
  | 'booking_created'
  | 'inquiry_created'
  | 'quote_updated'
  | 'accepted'
  | 'en_route'
  | 'arrived'
  | 'completed'
  | 'chat_message'
  | 'cancelled';

export interface EmailBookingPayload {
  id: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  serviceId?: string;
  serviceName: string;
  isMarriage?: boolean;
  quantity: number;
  locationType?: string;
  customAddress?: string;
  date: string;
  timeSlot: string;
  estimatedNotaryFee: number;
  estimatedTravelFee: number;
  estimatedTotal: number;
  additionalNotes?: string;
  etaNote?: string;
  quoteNote?: string;
  cancelReason?: string;
}

export interface EmailInquiryPayload {
  id: string;
  name: string;
  email: string;
  phone?: string;
  message: string;
}

export interface SendEmailRequestBody {
  event: ServerEmailEventType;
  booking?: EmailBookingPayload;
  inquiry?: EmailInquiryPayload;
  chat?: {
    senderRole: 'owner' | 'client';
    senderName: string;
    text: string;
  };
  cancelledBy?: 'owner' | 'client';
}

export interface EmailDispatchEntry {
  id: string;
  event: ServerEmailEventType;
  to: string;
  subject: string;
  status: 'sent' | 'simulated_dev' | 'failed' | 'skipped_cooldown';
  resendMessageId?: string;
  error?: string;
  timestamp: string;
}

export interface SendEmailResponseBody {
  ok: boolean;
  simulated: boolean;
  results: EmailDispatchEntry[];
  error?: string;
}

const VALID_EVENTS = new Set<ServerEmailEventType>([
  'booking_created',
  'inquiry_created',
  'quote_updated',
  'accepted',
  'en_route',
  'arrived',
  'completed',
  'chat_message',
  'cancelled',
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CHAT_COOLDOWN_MS = 30_000;
const chatCooldownMap = new Map<string, number>();

export function escapeHtml(input: unknown): string {
  const str = String(input ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHeaderText(input: unknown, maxLen = 140): string {
  return String(input ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function safeSiteUrl(rawUrl?: string): string {
  const candidate = (rawUrl || '').trim();
  if (candidate && /^https?:\/\/[a-zA-Z0-9.-]+(:\d+)?(\/.*)?$/.test(candidate)) {
    return candidate.replace(/\/+$/, '');
  }
  return 'https://notareez.org';
}

function formatMoney(amount: unknown): string {
  const num = Number(amount);
  if (!Number.isFinite(num) || num < 0) return '$0.00';
  return `$${num.toFixed(2)}`;
}

function isValidEmail(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.length > 4 && trimmed.length <= 254 && EMAIL_REGEX.test(trimmed);
}

function makeLogId(): string {
  return `eml_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

interface OutboundEmailSpec {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}

function renderEmailShell(params: {
  preheader: string;
  badge: string;
  title: string;
  subtitle?: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  secondaryCtaLabel?: string;
  secondaryCtaUrl?: string;
  footerNote?: string;
}): string {
  const {
    preheader,
    badge,
    title,
    subtitle,
    bodyHtml,
    ctaLabel,
    ctaUrl,
    secondaryCtaLabel,
    secondaryCtaUrl,
    footerNote,
  } = params;

  const ctaSection = ctaLabel && ctaUrl
    ? `
      <tr>
        <td align="center" style="padding: 24px 28px 8px 28px;">
          <a href="${escapeHtml(ctaUrl)}" target="_blank" rel="noopener noreferrer"
             style="display:inline-block;background:linear-gradient(180deg,#E5C87D 0%,#B58B2E 100%);background-color:#C9A243;color:#0F131B;font-family:'Georgia',serif;font-size:15px;font-weight:bold;text-decoration:none;padding:14px 30px;border-radius:10px;border:1px solid #F2DC9B;letter-spacing:0.4px;">
            ${escapeHtml(ctaLabel)}
          </a>
        </td>
      </tr>
      ${secondaryCtaLabel && secondaryCtaUrl ? `
      <tr>
        <td align="center" style="padding: 8px 28px 16px 28px;">
          <a href="${escapeHtml(secondaryCtaUrl)}" target="_blank" rel="noopener noreferrer"
             style="display:inline-block;color:#D4B46A;font-family:Arial,Helvetica,sans-serif;font-size:13px;font-weight:bold;text-decoration:underline;">
            ${escapeHtml(secondaryCtaLabel)}
          </a>
        </td>
      </tr>` : ''}
    `
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#090C12;font-family:Arial,Helvetica,sans-serif;color:#F3EFE4;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#090C12;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background-color:#121722;border:1px solid #8A6A24;border-radius:16px;overflow:hidden;">
          <!-- 24k Gold Top Trim -->
          <tr>
            <td style="height:5px;background:linear-gradient(90deg,#7B5C1B 0%,#F2DC9B 50%,#7B5C1B 100%);background-color:#C9A243;font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <!-- Brand Header -->
          <tr>
            <td align="center" style="padding:28px 28px 20px 28px;background-color:#0F131B;border-bottom:1px solid #2A3142;">
              <div style="display:inline-block;width:54px;height:54px;line-height:54px;border-radius:999px;border:2px solid #D4B46A;background-color:#191F2E;color:#F2DC9B;font-family:'Georgia',serif;font-size:20px;font-weight:bold;letter-spacing:1px;margin-bottom:12px;">
                NE
              </div>
              <div style="font-family:'Georgia',serif;font-size:20px;font-weight:bold;color:#F2DC9B;letter-spacing:0.6px;">
                NotarEez Signing Services
              </div>
              <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#B8C0D0;margin-top:4px;">
                Florida Mobile Notary &amp; Wedding Officiant
              </div>
              <div style="margin-top:16px;">
                <span style="display:inline-block;padding:5px 12px;border-radius:999px;border:1px solid #8A6A24;background-color:#1E1A11;color:#F2DC9B;font-size:11px;font-weight:bold;letter-spacing:1.2px;text-transform:uppercase;">
                  ${escapeHtml(badge)}
                </span>
              </div>
              <h1 style="margin:14px 0 0 0;font-family:'Georgia',serif;font-size:24px;line-height:1.28;color:#FFFFFF;font-weight:bold;">
                ${escapeHtml(title)}
              </h1>
              ${subtitle ? `<p style="margin:8px 0 0 0;font-size:14px;line-height:1.5;color:#C5CCDB;">${escapeHtml(subtitle)}</p>` : ''}
            </td>
          </tr>
          <!-- Main Body -->
          <tr>
            <td style="padding:26px 28px 10px 28px;font-size:14px;line-height:1.65;color:#E6E9F0;">
              ${bodyHtml}
            </td>
          </tr>
          <!-- CTA -->
          ${ctaSection}
          <!-- Footer -->
          <tr>
            <td style="padding:22px 28px 26px 28px;background-color:#0D1119;border-top:1px solid #252C3D;font-size:12px;line-height:1.6;color:#98A3B8;text-align:center;">
              <div style="color:#D4B46A;font-weight:bold;margin-bottom:4px;">
                Georgina &bull; Commissioned Florida Notary Public &bull; Polk County &amp; Central Florida
              </div>
              <div>
                Direct Phone: <a href="tel:4078640625" style="color:#F2DC9B;text-decoration:none;font-weight:bold;">(407) 864-0625</a>
                &nbsp;|&nbsp;
                Email: <a href="mailto:notareezsigning@gmail.com" style="color:#F2DC9B;text-decoration:none;">notareezsigning@gmail.com</a>
              </div>
              ${footerNote ? `<div style="margin-top:10px;font-size:11px;color:#7C879C;">${escapeHtml(footerNote)}</div>` : ''}
              <div style="margin-top:10px;font-size:11px;color:#6E788C;">
                I am not an attorney licensed to practice law in the State of Florida, and I may not give legal advice or accept fees for legal advice.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderBookingSummaryTable(b: EmailBookingPayload): string {
  const isMarriage = b.isMarriage || b.serviceId === 'marriage';
  const statRateDesc = isMarriage
    ? '$30.00/ceremony max per Fla. Stat. § 117.045'
    : '$10.00/act max per Fla. Stat. § 117.05';

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0;background-color:#181E2D;border:1px solid #2E374C;border-radius:12px;overflow:hidden;">
      <tr>
        <td colspan="2" style="padding:12px 16px;background-color:#1E2538;border-bottom:1px solid #2E374C;font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:#F2DC9B;">
          Appointment Details &bull; Ref #${escapeHtml(b.id)}
        </td>
      </tr>
      <tr>
        <td style="padding:10px 16px;color:#9BA6BC;font-size:13px;border-bottom:1px solid #242C3E;width:42%;">Client</td>
        <td style="padding:10px 16px;color:#FFFFFF;font-size:13px;font-weight:bold;border-bottom:1px solid #242C3E;">${escapeHtml(b.clientName)}</td>
      </tr>
      <tr>
        <td style="padding:10px 16px;color:#9BA6BC;font-size:13px;border-bottom:1px solid #242C3E;">Date &amp; Time</td>
        <td style="padding:10px 16px;color:#F2DC9B;font-size:13px;font-weight:bold;border-bottom:1px solid #242C3E;">${escapeHtml(b.date)} at ${escapeHtml(b.timeSlot)}</td>
      </tr>
      <tr>
        <td style="padding:10px 16px;color:#9BA6BC;font-size:13px;border-bottom:1px solid #242C3E;">Service</td>
        <td style="padding:10px 16px;color:#FFFFFF;font-size:13px;border-bottom:1px solid #242C3E;">${escapeHtml(b.serviceName)} &times; ${escapeHtml(b.quantity)}</td>
      </tr>
      ${b.customAddress ? `
      <tr>
        <td style="padding:10px 16px;color:#9BA6BC;font-size:13px;border-bottom:1px solid #242C3E;">Signing Location</td>
        <td style="padding:10px 16px;color:#FFFFFF;font-size:13px;border-bottom:1px solid #242C3E;">${escapeHtml(b.customAddress)}</td>
      </tr>` : ''}
      <tr>
        <td style="padding:10px 16px;color:#9BA6BC;font-size:13px;border-bottom:1px solid #242C3E;">
          Statutory Notarial Act Fee<br/>
          <span style="font-size:11px;color:#7F8BA3;">(${escapeHtml(statRateDesc)})</span>
        </td>
        <td style="padding:10px 16px;color:#FFFFFF;font-size:13px;font-weight:bold;text-align:right;border-bottom:1px solid #242C3E;">${formatMoney(b.estimatedNotaryFee)}</td>
      </tr>
      <tr>
        <td style="padding:10px 16px;color:#9BA6BC;font-size:13px;border-bottom:1px solid #242C3E;">
          Agreed Mobile Travel &amp; Convenience Fee<br/>
          <span style="font-size:11px;color:#7F8BA3;">(Agreed prior to travel, not set by state law)</span>
        </td>
        <td style="padding:10px 16px;color:#FFFFFF;font-size:13px;font-weight:bold;text-align:right;border-bottom:1px solid #242C3E;">${formatMoney(b.estimatedTravelFee)}</td>
      </tr>
      <tr>
        <td style="padding:13px 16px;background-color:#1E1A11;color:#F2DC9B;font-size:14px;font-weight:bold;">Total Estimate / Amount</td>
        <td style="padding:13px 16px;background-color:#1E1A11;color:#F2DC9B;font-size:16px;font-weight:bold;text-align:right;">${formatMoney(b.estimatedTotal)}</td>
      </tr>
    </table>
  `;
}

function buildEmailsForEvent(
  body: SendEmailRequestBody,
  ownerEmail: string,
  siteUrl: string
): { emails: OutboundEmailSpec[]; validationError?: string } {
  const { event, booking, inquiry, chat, cancelledBy } = body;

  if (event === 'inquiry_created') {
    if (!inquiry || !isValidEmail(inquiry.email)) {
      return { emails: [], validationError: 'Valid inquiry payload and email are required.' };
    }
    const ownerHtml = renderEmailShell({
      preheader: `New inquiry from ${inquiry.name}`,
      badge: 'New Dispatch Inquiry',
      title: `New Inquiry from ${inquiry.name}`,
      subtitle: 'Received via NotarEez storefront contact / after-hours request.',
      bodyHtml: `
        <p style="margin:0 0 14px 0;">A potential client submitted a new inquiry:</p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#181E2D;border:1px solid #2E374C;border-radius:12px;">
          <tr><td style="padding:10px 16px;color:#9BA6BC;border-bottom:1px solid #242C3E;width:32%;">Name</td><td style="padding:10px 16px;color:#FFFFFF;font-weight:bold;border-bottom:1px solid #242C3E;">${escapeHtml(inquiry.name)}</td></tr>
          <tr><td style="padding:10px 16px;color:#9BA6BC;border-bottom:1px solid #242C3E;">Email</td><td style="padding:10px 16px;color:#F2DC9B;border-bottom:1px solid #242C3E;">${escapeHtml(inquiry.email)}</td></tr>
          <tr><td style="padding:10px 16px;color:#9BA6BC;border-bottom:1px solid #242C3E;">Phone</td><td style="padding:10px 16px;color:#FFFFFF;border-bottom:1px solid #242C3E;">${escapeHtml(inquiry.phone || 'Not provided')}</td></tr>
          <tr><td style="padding:12px 16px;color:#9BA6BC;vertical-align:top;">Message</td><td style="padding:12px 16px;color:#FFFFFF;white-space:pre-line;">${escapeHtml(inquiry.message)}</td></tr>
        </table>
      `,
      ctaLabel: 'Open Owner Command Center',
      ctaUrl: `${siteUrl}/#owner`,
    });

    const clientHtml = renderEmailShell({
      preheader: 'We received your message at NotarEez Signing Services.',
      badge: 'Inquiry Received',
      title: 'Thank You for Reaching Out',
      subtitle: 'Georgina has received your request and will respond promptly.',
      bodyHtml: `
        <p style="margin:0 0 12px 0;">Hello ${escapeHtml(inquiry.name)},</p>
        <p style="margin:0 0 14px 0;">Thank you for contacting <strong>NotarEez Signing Services</strong>. We received your inquiry and will get back to you shortly with availability and an upfront quote.</p>
        <div style="background-color:#181E2D;border-left:3px solid #D4B46A;padding:12px 16px;border-radius:8px;color:#D6DCE8;white-space:pre-line;">
          ${escapeHtml(inquiry.message)}
        </div>
        <p style="margin:16px 0 0 0;font-size:13px;color:#B8C0D0;">Need urgent hospital, nursing home, or same-day notarization? Call or text Georgina directly at <strong style="color:#F2DC9B;">(407) 864-0625</strong>.</p>
      `,
      ctaLabel: 'Visit NotarEez',
      ctaUrl: siteUrl,
    });

    return {
      emails: [
        {
          to: ownerEmail,
          subject: sanitizeHeaderText(`[NotarEez Inquiry] New Request from ${inquiry.name}`),
          html: ownerHtml,
          replyTo: inquiry.email.trim(),
        },
        {
          to: inquiry.email.trim(),
          subject: sanitizeHeaderText(`We Received Your Inquiry — NotarEez Signing Services`),
          html: clientHtml,
          replyTo: ownerEmail,
        },
      ],
    };
  }

  if (!booking || !isValidEmail(booking.clientEmail)) {
    return { emails: [], validationError: 'Valid booking payload and clientEmail are required.' };
  }

  const clientPortalUrl = `${siteUrl}/?booking=${encodeURIComponent(booking.id)}#appointments`;
  const ownerPortalUrl = `${siteUrl}/#owner`;

  switch (event) {
    case 'booking_created': {
      const clientHtml = renderEmailShell({
        preheader: `Booking request #${booking.id} received for ${booking.date} at ${booking.timeSlot}.`,
        badge: 'Booking Request Received',
        title: 'We Received Your Booking Request',
        subtitle: `Reference #${booking.id} — Pending Notary Confirmation`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">Hello ${escapeHtml(booking.clientName)},</p>
          <p style="margin:0 0 14px 0;">Thank you for choosing <strong>NotarEez Signing Services</strong>. Your mobile notary request is now in Georgina's queue for quick review and slot confirmation.</p>
          ${renderBookingSummaryTable(booking)}
          ${booking.additionalNotes ? `<p style="margin:12px 0;font-size:13px;color:#C5CCDB;"><strong style="color:#F2DC9B;">Your Notes:</strong> ${escapeHtml(booking.additionalNotes)}</p>` : ''}
          <p style="margin:12px 0 0 0;font-size:13px;color:#B8C0D0;">You can track live status updates, approve quotes, or message Georgina anytime from your Appointments portal.</p>
        `,
        ctaLabel: 'Track Your Appointment',
        ctaUrl: clientPortalUrl,
      });

      const ownerHtml = renderEmailShell({
        preheader: `New booking #${booking.id} from ${booking.clientName} (${formatMoney(booking.estimatedTotal)})`,
        badge: 'Instant Dispatch Alert',
        title: `New Mobile Signing Request`,
        subtitle: `${booking.clientName} • ${booking.date} at ${booking.timeSlot}`,
        bodyHtml: `
          <p style="margin:0 0 10px 0;">A new client booking request is waiting in your <strong>Pending Inquiries &amp; Quotes</strong> queue.</p>
          <p style="margin:0 0 14px 0;font-size:13px;color:#C5CCDB;">
            <strong>Client Contact:</strong> ${escapeHtml(booking.clientPhone || 'N/A')} &bull; ${escapeHtml(booking.clientEmail)}
          </p>
          ${renderBookingSummaryTable(booking)}
          ${booking.additionalNotes ? `<div style="background-color:#1E1A11;border:1px solid #8A6A24;border-radius:10px;padding:12px 14px;color:#F3EFE4;font-size:13px;"><strong style="color:#F2DC9B;">Client Notes:</strong> ${escapeHtml(booking.additionalNotes)}</div>` : ''}
        `,
        ctaLabel: 'Review & Force Confirm in Owner Portal',
        ctaUrl: ownerPortalUrl,
      });

      return {
        emails: [
          {
            to: booking.clientEmail.trim(),
            subject: sanitizeHeaderText(`Booking Request Received (#${booking.id}) — NotarEez`),
            html: clientHtml,
            replyTo: ownerEmail,
          },
          {
            to: ownerEmail,
            subject: sanitizeHeaderText(`[New Booking #${booking.id}] ${booking.clientName} — ${booking.date} ${booking.timeSlot}`),
            html: ownerHtml,
            replyTo: booking.clientEmail.trim(),
          },
        ],
      };
    }

    case 'quote_updated': {
      const clientHtml = renderEmailShell({
        preheader: `Updated quote ready for your approval — Total ${formatMoney(booking.estimatedTotal)}.`,
        badge: 'Action Required • Updated Quote',
        title: 'Your Updated Mobile Notary Quote Is Ready',
        subtitle: `Please review and approve to lock in ${booking.date} at ${booking.timeSlot}.`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">Hello ${escapeHtml(booking.clientName)},</p>
          <p style="margin:0 0 14px 0;">Georgina has prepared an updated, all-inclusive quote for your mobile signing request. Your time slot will be locked in as soon as you tap <strong>Approve Quote</strong>.</p>
          ${booking.quoteNote ? `<div style="margin:14px 0;background-color:#1E1A11;border-left:3px solid #D4B46A;padding:12px 16px;border-radius:8px;color:#F3EFE4;font-size:13px;"><strong style="color:#F2DC9B;">Note from Georgina:</strong> ${escapeHtml(booking.quoteNote)}</div>` : ''}
          ${renderBookingSummaryTable(booking)}
        `,
        ctaLabel: 'Review & Approve Quote Now',
        ctaUrl: clientPortalUrl,
      });

      return {
        emails: [
          {
            to: booking.clientEmail.trim(),
            subject: sanitizeHeaderText(`Action Required: Approve Your NotarEez Quote (#${booking.id})`),
            html: clientHtml,
            replyTo: ownerEmail,
          },
        ],
      };
    }

    case 'accepted': {
      const clientHtml = renderEmailShell({
        preheader: `Confirmed & locked for ${booking.date} at ${booking.timeSlot}!`,
        badge: 'Confirmed & Slot Locked',
        title: 'Your Appointment Is Confirmed',
        subtitle: `${booking.date} at ${booking.timeSlot} — Hourly Slot Reserved`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">Hello ${escapeHtml(booking.clientName)},</p>
          <p style="margin:0 0 14px 0;">Great news! Your mobile notary appointment is officially <strong>confirmed and locked on Georgina's schedule</strong>.</p>
          ${renderBookingSummaryTable(booking)}
          <div style="margin-top:16px;background-color:#17221B;border:1px solid #2D6A4F;border-radius:10px;padding:14px 16px;font-size:13px;color:#D8F3DC;">
            <div style="font-weight:bold;color:#95D5B2;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.8px;font-size:11px;">Important Florida Signing Checklist</div>
            <ul style="margin:0;padding-left:18px;line-height:1.6;">
              <li>Please have a <strong>valid, unexpired government-issued photo ID</strong> ready for every signer (Florida Driver's License, State ID, U.S. Passport, or Military ID).</li>
              <li><strong>Do not sign your documents</strong> before Georgina arrives — signatures must be witnessed in person.</li>
              <li>Ensure all signers and any required witnesses are present at the scheduled time.</li>
            </ul>
          </div>
        `,
        ctaLabel: 'View Live Status & Message Georgina',
        ctaUrl: clientPortalUrl,
      });

      return {
        emails: [
          {
            to: booking.clientEmail.trim(),
            subject: sanitizeHeaderText(`Appointment Confirmed & Locked: ${booking.date} at ${booking.timeSlot} (#${booking.id})`),
            html: clientHtml,
            replyTo: ownerEmail,
          },
        ],
      };
    }

    case 'en_route': {
      const etaText = booking.etaNote?.trim() || 'On the way now — see you shortly!';
      const clientHtml = renderEmailShell({
        preheader: `Georgina is on the way! ${etaText}`,
        badge: 'Live Dispatch Update',
        title: 'Georgina Is En Route!',
        subtitle: `Heading to ${booking.customAddress || 'your signing location'}`,
        bodyHtml: `
          <p style="margin:0 0 14px 0;">Hello ${escapeHtml(booking.clientName)},</p>
          <div style="margin:0 0 18px 0;background-color:#1E1A11;border:1px solid #D4B46A;border-radius:12px;padding:16px 18px;text-align:center;">
            <div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#D4B46A;font-weight:bold;">Estimated Arrival / Dispatch Note</div>
            <div style="font-family:'Georgia',serif;font-size:20px;font-weight:bold;color:#FFFFFF;margin-top:6px;">${escapeHtml(etaText)}</div>
          </div>
          <p style="margin:0 0 12px 0;font-size:13px;color:#C5CCDB;">Please have your unsigned documents and valid government-issued photo ID ready. If there are gate codes, parking details, or hospital room numbers to share, reply right inside your appointment chat or call <strong style="color:#F2DC9B;">(407) 864-0625</strong>.</p>
          ${renderBookingSummaryTable(booking)}
        `,
        ctaLabel: 'Open Live Chat & Tracking',
        ctaUrl: clientPortalUrl,
      });

      return {
        emails: [
          {
            to: booking.clientEmail.trim(),
            subject: sanitizeHeaderText(`Georgina Is En Route! (${etaText}) — NotarEez #${booking.id}`),
            html: clientHtml,
            replyTo: ownerEmail,
          },
        ],
      };
    }

    case 'arrived': {
      const clientHtml = renderEmailShell({
        preheader: `Georgina has arrived at your signing location.`,
        badge: 'Notary On Location',
        title: 'Your Mobile Notary Has Arrived',
        subtitle: `Appointment #${booking.id} • ${booking.customAddress || 'On Location'}`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">Hello ${escapeHtml(booking.clientName)},</p>
          <p style="margin:0 0 16px 0;">Georgina has arrived at your location and is ready to complete your notarization.</p>
          <div style="background-color:#181E2D;border:1px solid #D4B46A;border-radius:12px;padding:14px 16px;font-size:13px;color:#E6E9F0;">
            Need to coordinate entry, lobby check-in, or room number? Call or text Georgina at <strong style="color:#F2DC9B;">(407) 864-0625</strong> or reply in your live appointment chat.
          </div>
        `,
        ctaLabel: 'Message Georgina Now',
        ctaUrl: clientPortalUrl,
      });

      return {
        emails: [
          {
            to: booking.clientEmail.trim(),
            subject: sanitizeHeaderText(`Your Notary Has Arrived — NotarEez Signing Services (#${booking.id})`),
            html: clientHtml,
            replyTo: ownerEmail,
          },
        ],
      };
    }

    case 'completed': {
      const isMarriage = booking.isMarriage || booking.serviceId === 'marriage';
      const statutoryLawLine = isMarriage
        ? 'Florida Statutory Marriage Solemnization Fee ($30.00 max per Fla. Stat. § 117.045)'
        : 'Statutory Notarial Act Fee ($10.00/act max per Fla. Stat. § 117.05)';
      const completedDate = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

      const clientHtml = renderEmailShell({
        preheader: `Official Florida Itemized Receipt for #${booking.id} — Total ${formatMoney(booking.estimatedTotal)}.`,
        badge: 'Official Florida Itemized Receipt',
        title: 'Thank You — Signing Completed',
        subtitle: `Receipt #${booking.id} • Issued ${completedDate}`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">Hello ${escapeHtml(booking.clientName)},</p>
          <p style="margin:0 0 16px 0;">Thank you for trusting <strong>NotarEez Signing Services</strong> with your important documents. Below is your official itemized receipt in compliance with Florida Statute Chapter 117 fee separation requirements.</p>

          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0;background-color:#181E2D;border:1px solid #8A6A24;border-radius:12px;overflow:hidden;">
            <tr>
              <td colspan="2" style="padding:12px 16px;background-color:#1E1A11;border-bottom:1px solid #8A6A24;font-size:12px;font-weight:bold;letter-spacing:1.1px;text-transform:uppercase;color:#F2DC9B;">
                Florida Statutory Itemized Fee Breakdown
              </td>
            </tr>
            <tr>
              <td style="padding:10px 16px;color:#9BA6BC;font-size:13px;border-bottom:1px solid #242C3E;">Receipt / Booking ID</td>
              <td style="padding:10px 16px;color:#FFFFFF;font-size:13px;font-weight:bold;text-align:right;border-bottom:1px solid #242C3E;">${escapeHtml(booking.id)}</td>
            </tr>
            <tr>
              <td style="padding:10px 16px;color:#9BA6BC;font-size:13px;border-bottom:1px solid #242C3E;">Service Date &amp; Location</td>
              <td style="padding:10px 16px;color:#FFFFFF;font-size:13px;text-align:right;border-bottom:1px solid #242C3E;">${escapeHtml(booking.date)} &bull; ${escapeHtml(booking.customAddress || 'Mobile Signing')}</td>
            </tr>
            <tr>
              <td style="padding:12px 16px;color:#FFFFFF;font-size:13px;border-bottom:1px solid #242C3E;">
                <strong>${escapeHtml(statutoryLawLine)}</strong><br/>
                <span style="font-size:12px;color:#9BA6BC;">${escapeHtml(booking.serviceName)} &times; ${escapeHtml(booking.quantity)}</span>
              </td>
              <td style="padding:12px 16px;color:#FFFFFF;font-size:14px;font-weight:bold;text-align:right;border-bottom:1px solid #242C3E;vertical-align:top;">
                ${formatMoney(booking.estimatedNotaryFee)}
              </td>
            </tr>
            <tr>
              <td style="padding:12px 16px;color:#FFFFFF;font-size:13px;border-bottom:1px solid #242C3E;">
                <strong>Agreed Mobile Travel &amp; Convenience Fee</strong><br/>
                <span style="font-size:12px;color:#9BA6BC;">Agreed prior to travel; mobile dispatch &amp; convenience fee is separate from and not set by Florida state law.</span>
              </td>
              <td style="padding:12px 16px;color:#FFFFFF;font-size:14px;font-weight:bold;text-align:right;border-bottom:1px solid #242C3E;vertical-align:top;">
                ${formatMoney(booking.estimatedTravelFee)}
              </td>
            </tr>
            <tr>
              <td style="padding:14px 16px;background-color:#1E1A11;color:#F2DC9B;font-size:15px;font-weight:bold;">
                Total Paid / Due
              </td>
              <td style="padding:14px 16px;background-color:#1E1A11;color:#F2DC9B;font-size:18px;font-weight:bold;text-align:right;">
                ${formatMoney(booking.estimatedTotal)}
              </td>
            </tr>
          </table>

          <p style="margin:14px 0 0 0;font-size:13px;color:#C5CCDB;">
            Your feedback means the world to a local small business. If Georgina provided five-star care today, we would love a brief review!
          </p>
        `,
        ctaLabel: 'Leave a 5-Star Review',
        ctaUrl: `${siteUrl}/#testimonials`,
        secondaryCtaLabel: 'View Appointment History',
        secondaryCtaUrl: clientPortalUrl,
        footerNote:
          'Florida Statutory Fee Disclosure: Notarial fees are strictly itemized separately from agreed mobile travel and convenience fees in accordance with Fla. Stat. § 117.05.',
      });

      return {
        emails: [
          {
            to: booking.clientEmail.trim(),
            subject: sanitizeHeaderText(`Official Florida Receipt — NotarEez Signing Services (#${booking.id})`),
            html: clientHtml,
            replyTo: ownerEmail,
          },
        ],
      };
    }

    case 'chat_message': {
      if (!chat || !chat.text?.trim()) {
        return { emails: [], validationError: 'Chat message text is required.' };
      }
      const isFromOwner = chat.senderRole === 'owner';
      const targetEmail = isFromOwner ? booking.clientEmail.trim() : ownerEmail;
      const replyToEmail = isFromOwner ? ownerEmail : booking.clientEmail.trim();
      const targetUrl = isFromOwner ? clientPortalUrl : ownerPortalUrl;
      const recipientGreeting = isFromOwner ? `Hello ${booking.clientName},` : 'Hi Georgina,';

      const html = renderEmailShell({
        preheader: `New message from ${chat.senderName}: ${chat.text.slice(0, 80)}`,
        badge: 'New Portal Message',
        title: `New Message Regarding #${booking.id}`,
        subtitle: `From ${chat.senderName} • ${booking.date} at ${booking.timeSlot}`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">${escapeHtml(recipientGreeting)}</p>
          <p style="margin:0 0 14px 0;">You have a new message on your NotarEez signing thread:</p>
          <div style="background-color:#181E2D;border-left:4px solid #D4B46A;border-radius:10px;padding:16px 18px;color:#FFFFFF;font-size:14px;line-height:1.6;white-space:pre-line;">
            ${escapeHtml(chat.text.trim())}
          </div>
          <p style="margin:14px 0 0 0;font-size:12px;color:#9BA6BC;">
            Reply directly inside the portal to keep your full message history synchronized in real time.
          </p>
        `,
        ctaLabel: isFromOwner ? 'Reply in My Appointments' : 'Reply in Owner Messages',
        ctaUrl: targetUrl,
      });

      return {
        emails: [
          {
            to: targetEmail,
            subject: sanitizeHeaderText(`New Message on Booking #${booking.id} from ${chat.senderName}`),
            html,
            replyTo: replyToEmail,
          },
        ],
      };
    }

    case 'cancelled': {
      const byClient = cancelledBy === 'client';
      const reasonLine = booking.cancelReason?.trim();
      const clientHtml = renderEmailShell({
        preheader: `Appointment #${booking.id} has been cancelled and the slot released.`,
        badge: 'Appointment Cancelled',
        title: 'Appointment Cancelled',
        subtitle: `Reference #${booking.id} • ${booking.date} at ${booking.timeSlot}`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;">Hello ${escapeHtml(booking.clientName)},</p>
          <p style="margin:0 0 14px 0;">This confirms that your mobile notary appointment for <strong>${escapeHtml(booking.date)} at ${escapeHtml(booking.timeSlot)}</strong> has been cancelled and the reserved time slot has been released.</p>
          ${reasonLine ? `<div style="background-color:#181E2D;border-left:3px solid #D4B46A;padding:12px 16px;border-radius:8px;color:#E6E9F0;font-size:13px;margin-bottom:14px;"><strong>Note:</strong> ${escapeHtml(reasonLine)}</div>` : ''}
          <p style="margin:0;font-size:13px;color:#C5CCDB;">Whenever you are ready to reschedule, you can book a new time online anytime or call Georgina at <strong style="color:#F2DC9B;">(407) 864-0625</strong>.</p>
        `,
        ctaLabel: 'Reschedule Online',
        ctaUrl: `${siteUrl}/#book`,
      });

      const ownerHtml = renderEmailShell({
        preheader: `${booking.clientName} cancelled booking #${booking.id}. Slot released.`,
        badge: 'Client Cancellation Alert',
        title: `Booking #${booking.id} Cancelled by Client`,
        subtitle: `${booking.date} at ${booking.timeSlot} is now open again`,
        bodyHtml: `
          <p style="margin:0 0 12px 0;"><strong>${escapeHtml(booking.clientName)}</strong> cancelled their appointment from the customer portal. The hourly slot has been automatically unlocked on your schedule.</p>
          ${reasonLine ? `<p style="margin:0 0 12px 0;font-size:13px;color:#C5CCDB;"><strong style="color:#F2DC9B;">Reason:</strong> ${escapeHtml(reasonLine)}</p>` : ''}
          ${renderBookingSummaryTable(booking)}
        `,
        ctaLabel: 'View Schedule in Owner Portal',
        ctaUrl: ownerPortalUrl,
      });

      return {
        emails: byClient
          ? [
              {
                to: ownerEmail,
                subject: sanitizeHeaderText(`[Cancelled by Client #${booking.id}] ${booking.clientName} — ${booking.date} ${booking.timeSlot}`),
                html: ownerHtml,
                replyTo: booking.clientEmail.trim(),
              },
              {
                to: booking.clientEmail.trim(),
                subject: sanitizeHeaderText(`Cancellation Confirmed (#${booking.id}) — NotarEez`),
                html: clientHtml,
                replyTo: ownerEmail,
              },
            ]
          : [
              {
                to: booking.clientEmail.trim(),
                subject: sanitizeHeaderText(`Appointment Cancelled (#${booking.id}) — NotarEez Signing Services`),
                html: clientHtml,
                replyTo: ownerEmail,
              },
            ],
      };
    }

    default:
      return { emails: [], validationError: 'Unsupported email event type.' };
  }
}

export async function handleSendEmailRequest(
  rawBody: unknown
): Promise<{ httpStatus: number; body: SendEmailResponseBody }> {
  if (!rawBody || typeof rawBody !== 'object') {
    return {
      httpStatus: 400,
      body: { ok: false, simulated: false, results: [], error: 'Invalid JSON request body.' },
    };
  }

  const reqBody = rawBody as SendEmailRequestBody;
  if (!reqBody.event || !VALID_EVENTS.has(reqBody.event)) {
    return {
      httpStatus: 400,
      body: { ok: false, simulated: false, results: [], error: 'Missing or invalid email event type.' },
    };
  }

  const apiKey = process.env.RESEND_API_KEY?.trim() || '';
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    'NotarEez Signing Services <notifications@notareez.org>';
  const ownerEmail =
    process.env.OWNER_NOTIFICATION_EMAIL?.trim() || 'notareezsigning@gmail.com';
  const siteUrl = safeSiteUrl(process.env.PUBLIC_SITE_URL || process.env.APP_URL);

  // Enforce 30-second server-side cooldown on rapid-fire chat messages per booking & sender
  if (reqBody.event === 'chat_message' && reqBody.booking?.id && reqBody.chat?.senderRole) {
    const cooldownKey = `${reqBody.booking.id}:${reqBody.chat.senderRole}`;
    const lastSentAt = chatCooldownMap.get(cooldownKey) || 0;
    const now = Date.now();
    if (now - lastSentAt < CHAT_COOLDOWN_MS) {
      const targetEmail =
        reqBody.chat.senderRole === 'owner'
          ? reqBody.booking.clientEmail || 'client'
          : ownerEmail;
      return {
        httpStatus: 200,
        body: {
          ok: true,
          simulated: !apiKey,
          results: [
            {
              id: makeLogId(),
              event: 'chat_message',
              to: targetEmail,
              subject: `New Message on Booking #${reqBody.booking.id}`,
              status: 'skipped_cooldown',
              timestamp: new Date().toISOString(),
            },
          ],
        },
      };
    }
    chatCooldownMap.set(cooldownKey, now);
    // Keep map bounded
    if (chatCooldownMap.size > 500) {
      const oldestKey = chatCooldownMap.keys().next().value;
      if (oldestKey) chatCooldownMap.delete(oldestKey);
    }
  }

  const { emails, validationError } = buildEmailsForEvent(reqBody, ownerEmail, siteUrl);
  if (validationError || emails.length === 0) {
    return {
      httpStatus: 400,
      body: {
        ok: false,
        simulated: false,
        results: [],
        error: validationError || 'No recipients resolved for this event.',
      },
    };
  }

  const results: EmailDispatchEntry[] = [];
  const isSimulated = !apiKey;

  for (const spec of emails) {
    const timestamp = new Date().toISOString();
    if (isSimulated) {
      const simId = `sim_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      console.log(
        `[Resend simulated_dev] event=${reqBody.event} to=${spec.to} subject="${spec.subject}" replyTo=${spec.replyTo || 'none'} id=${simId}`
      );
      results.push({
        id: makeLogId(),
        event: reqBody.event,
        to: spec.to,
        subject: spec.subject,
        status: 'simulated_dev',
        resendMessageId: simId,
        timestamp,
      });
      continue;
    }

    try {
      const resendPayload: Record<string, unknown> = {
        from: fromEmail,
        to: [spec.to],
        subject: spec.subject,
        html: spec.html,
      };
      if (spec.replyTo && isValidEmail(spec.replyTo)) {
        resendPayload.reply_to = spec.replyTo;
      }

      // Strictly await fetch before returning HTTP status (required for Vercel serverless)
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(resendPayload),
      });

      const responseData = (await response.json().catch(() => ({}))) as {
        id?: string;
        message?: string;
        name?: string;
      };

      if (!response.ok) {
        const errMsg = responseData.message || `Resend HTTP ${response.status}`;
        console.error(`[Resend Error] event=${reqBody.event} to=${spec.to}:`, errMsg);
        results.push({
          id: makeLogId(),
          event: reqBody.event,
          to: spec.to,
          subject: spec.subject,
          status: 'failed',
          error: errMsg,
          timestamp,
        });
      } else {
        results.push({
          id: makeLogId(),
          event: reqBody.event,
          to: spec.to,
          subject: spec.subject,
          status: 'sent',
          resendMessageId: responseData.id || undefined,
          timestamp,
        });
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Network error calling Resend API';
      console.error(`[Resend Exception] event=${reqBody.event} to=${spec.to}:`, errMsg);
      results.push({
        id: makeLogId(),
        event: reqBody.event,
        to: spec.to,
        subject: spec.subject,
        status: 'failed',
        error: errMsg,
        timestamp,
      });
    }
  }

  const anySucceeded = results.some(
    (r) => r.status === 'sent' || r.status === 'simulated_dev' || r.status === 'skipped_cooldown'
  );

  return {
    httpStatus: anySucceeded ? 200 : 502,
    body: {
      ok: anySucceeded,
      simulated: isSimulated,
      results,
      error: anySucceeded ? undefined : results.find((r) => r.error)?.error,
    },
  };
}
