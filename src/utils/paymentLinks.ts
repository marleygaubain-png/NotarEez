import { AcceptedPaymentsConfig, PaymentMethodEntry, PaymentMethodId } from '../types';

export function sanitizeHttpsUrl(raw?: string): string | null {
  const val = (raw || '').trim();
  if (!val) return null;
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function buildPaymentLaunchUrl(
  methodId: Exclude<PaymentMethodId, 'in_person'>,
  entry: PaymentMethodEntry,
  amount: number,
  bookingId: string
): string | null {
  const safeCustom = sanitizeHttpsUrl(entry.paymentUrl);
  const formattedAmt = Math.max(0, amount).toFixed(2);
  const cleanHandle = entry.handle.trim();

  if (safeCustom) {
    if (methodId === 'cashapp' && !/\d/.test(safeCustom.split('/').pop() || '')) {
      return `${safeCustom.replace(/\/+$/, '')}/${formattedAmt}`;
    }
    if (methodId === 'paypal' && !/\d/.test(safeCustom.split('/').pop() || '')) {
      return `${safeCustom.replace(/\/+$/, '')}/${formattedAmt}`;
    }
    return safeCustom;
  }

  if (!cleanHandle) return null;

  if (methodId === 'cashapp') {
    const tag = cleanHandle.replace(/^@/, '').replace(/^\$+/, '');
    if (!/^[a-zA-Z0-9._-]{1,40}$/.test(tag)) return null;
    return `https://cash.app/$${encodeURIComponent(tag)}/${formattedAmt}`;
  }

  if (methodId === 'venmo') {
    const user = cleanHandle.replace(/^[@$]+/, '');
    if (!/^[a-zA-Z0-9._-]{1,50}$/.test(user)) return null;
    const note = encodeURIComponent(`NotarEez Booking #${bookingId}`);
    return `https://venmo.com/u/${encodeURIComponent(user)}?txn=pay&amount=${encodeURIComponent(formattedAmt)}&note=${note}`;
  }

  if (methodId === 'paypal') {
    // Support full paypal.me path or username
    const stripped = cleanHandle
      .replace(/^https?:\/\/(www\.)?paypal\.me\//i, '')
      .replace(/^[@/]+/, '')
      .replace(/\/+$/, '');
    if (!/^[a-zA-Z0-9._-]{1,60}$/.test(stripped)) return null;
    return `https://paypal.me/${encodeURIComponent(stripped)}/${formattedAmt}`;
  }

  return null;
}

export function getEnabledPaymentMethods(
  config: AcceptedPaymentsConfig
): Array<{ id: Exclude<PaymentMethodId, 'in_person'>; entry: PaymentMethodEntry }> {
  const order: Array<Exclude<PaymentMethodId, 'in_person'>> = [
    'cashapp',
    'zelle',
    'venmo',
    'paypal',
    'chime',
  ];
  return order
    .map((id) => ({ id, entry: config.methods[id] }))
    .filter((item) => item.entry && item.entry.enabled);
}
