import {
  Booking,
  ContactInquiry,
  EmailDeliveryLogEntry,
  EmailEventType,
  NOTARY_SERVICES,
  PAYMENT_METHOD_LABELS,
} from '../types';

export interface DispatchEmailResponse {
  ok: boolean;
  simulated: boolean;
  results: EmailDeliveryLogEntry[];
  error?: string;
}

const CLIENT_CHAT_COOLDOWN_MS = 30_000;
const clientChatCooldownMap = new Map<string, number>();

function toBookingEmailPayload(
  booking: Booking,
  extra?: { etaNote?: string; quoteNote?: string; cancelReason?: string }
) {
  const service = NOTARY_SERVICES.find((s) => s.id === booking.serviceId);
  return {
    id: booking.id,
    clientName: booking.clientName,
    clientEmail: booking.clientEmail,
    clientPhone: booking.clientPhone,
    serviceId: booking.serviceId,
    serviceName: service?.name || 'Notarial Act',
    isMarriage: booking.serviceId === 'marriage',
    quantity: booking.quantity || 1,
    locationType: booking.locationType,
    customAddress: booking.customAddress,
    date: booking.date,
    timeSlot: booking.timeSlot,
    estimatedNotaryFee: booking.estimatedNotaryFee,
    baseTravelFee: booking.baseTravelFee,
    estimatedTravelFee: booking.estimatedTravelFee,
    estimatedTotal: booking.estimatedTotal,
    referralCodeUsed: booking.referralCodeUsed,
    referralDiscountAmount: booking.referralDiscountAmount,
    travelCreditApplied: booking.travelCreditApplied,
    additionalNotes: booking.additionalNotes,
    etaNote: extra?.etaNote ?? booking.etaNote,
    quoteNote: extra?.quoteNote ?? booking.pendingQuote?.note,
    cancelReason: extra?.cancelReason,
    paymentStatus: booking.paymentStatus,
    paymentMethodLabel: booking.paymentMethod
      ? PAYMENT_METHOD_LABELS[booking.paymentMethod]
      : undefined,
    paymentReference: booking.paymentReference,
  };
}

export async function dispatchBookingEmail(params: {
  event: Exclude<EmailEventType, 'inquiry_created'>;
  booking: Booking;
  chat?: { senderRole: 'owner' | 'client'; senderName: string; text: string };
  cancelledBy?: 'owner' | 'client';
  etaNote?: string;
  quoteNote?: string;
  cancelReason?: string;
}): Promise<DispatchEmailResponse> {
  const { event, booking, chat, cancelledBy, etaNote, quoteNote, cancelReason } = params;

  // Client-side 30-second cooldown guard for rapid-fire chat messages (mirrors server-side guard)
  if (event === 'chat_message' && chat) {
    const key = `${booking.id}:${chat.senderRole}`;
    const lastTs = clientChatCooldownMap.get(key) || 0;
    const now = Date.now();
    if (now - lastTs < CLIENT_CHAT_COOLDOWN_MS) {
      return {
        ok: true,
        simulated: false,
        results: [
          {
            id: `eml_cd_${now}`,
            event: 'chat_message',
            to: chat.senderRole === 'owner' ? booking.clientEmail : 'Owner',
            subject: `New Message on Booking #${booking.id}`,
            status: 'skipped_cooldown',
            timestamp: new Date(now).toISOString(),
          },
        ],
      };
    }
    clientChatCooldownMap.set(key, now);
  }

  try {
    const res = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event,
        booking: toBookingEmailPayload(booking, { etaNote, quoteNote, cancelReason }),
        chat,
        cancelledBy,
      }),
    });

    const data = (await res.json().catch(() => null)) as DispatchEmailResponse | null;
    if (!data || !Array.isArray(data.results)) {
      return {
        ok: false,
        simulated: false,
        results: [
          {
            id: `eml_err_${Date.now()}`,
            event,
            to: booking.clientEmail,
            subject: `NotarEez Notification (${event})`,
            status: 'failed',
            error: `HTTP ${res.status}`,
            timestamp: new Date().toISOString(),
          },
        ],
        error: `Email endpoint returned HTTP ${res.status}`,
      };
    }

    return data;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error sending email';
    return {
      ok: false,
      simulated: false,
      results: [
        {
          id: `eml_net_${Date.now()}`,
          event,
          to: booking.clientEmail,
          subject: `NotarEez Notification (${event})`,
          status: 'failed',
          error: msg,
          timestamp: new Date().toISOString(),
        },
      ],
      error: msg,
    };
  }
}

export async function dispatchInquiryEmail(
  inquiry: ContactInquiry
): Promise<DispatchEmailResponse> {
  try {
    const res = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'inquiry_created',
        inquiry,
      }),
    });
    const data = (await res.json().catch(() => null)) as DispatchEmailResponse | null;
    if (!data || !Array.isArray(data.results)) {
      return {
        ok: false,
        simulated: false,
        results: [],
        error: `Email endpoint returned HTTP ${res.status}`,
      };
    }
    return data;
  } catch (err) {
    return {
      ok: false,
      simulated: false,
      results: [],
      error: err instanceof Error ? err.message : 'Network error sending inquiry email',
    };
  }
}

export async function dispatchDirectMessageEmail(params: {
  threadId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  chat: { senderRole: 'owner' | 'client'; senderName: string; text: string };
}): Promise<DispatchEmailResponse> {
  const { threadId, customerName, customerEmail, customerPhone, chat } = params;
  const key = `direct:${threadId}:${chat.senderRole}`;
  const lastTs = clientChatCooldownMap.get(key) || 0;
  const now = Date.now();
  if (now - lastTs < CLIENT_CHAT_COOLDOWN_MS) {
    return {
      ok: true,
      simulated: false,
      results: [
        {
          id: `eml_cd_${now}`,
          event: 'chat_message',
          to: chat.senderRole === 'owner' ? customerEmail : 'Owner',
          subject: 'Direct Message — NotarEez Signing Services',
          status: 'skipped_cooldown',
          timestamp: new Date(now).toISOString(),
        },
      ],
    };
  }
  clientChatCooldownMap.set(key, now);

  try {
    const res = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'chat_message',
        directThread: {
          id: threadId,
          customerName,
          customerEmail,
          customerPhone,
        },
        chat,
      }),
    });
    const data = (await res.json().catch(() => null)) as DispatchEmailResponse | null;
    if (!data || !Array.isArray(data.results)) {
      return {
        ok: false,
        simulated: false,
        results: [
          {
            id: `eml_err_${Date.now()}`,
            event: 'chat_message',
            to: chat.senderRole === 'owner' ? customerEmail : 'Owner',
            subject: 'Direct Message — NotarEez Signing Services',
            status: 'failed',
            error: `HTTP ${res.status}`,
            timestamp: new Date().toISOString(),
          },
        ],
        error: `Email endpoint returned HTTP ${res.status}`,
      };
    }
    return data;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error sending email';
    return {
      ok: false,
      simulated: false,
      results: [
        {
          id: `eml_net_${Date.now()}`,
          event: 'chat_message',
          to: chat.senderRole === 'owner' ? customerEmail : 'Owner',
          subject: 'Direct Message — NotarEez Signing Services',
          status: 'failed',
          error: msg,
          timestamp: new Date().toISOString(),
        },
      ],
      error: msg,
    };
  }
}
