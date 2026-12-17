export interface NotaryService {
  id: string;
  name: string;
  description: string;
  fee: number;
  feeLabel: string;
  category: 'standard' | 'special';
  iconName: string;
}

export interface TravelOption {
  id: string;
  name: string;
  description: string;
  iconName: string;
}

export interface TravelBracket {
  id: string;
  milesRange: string;
  fee: number;
}

export type CanonicalBookingStatus =
  | 'pending_review'
  | 'quote_sent'
  | 'accepted'
  | 'en_route'
  | 'arrived'
  | 'completed'
  | 'cancelled';

/** Supports both the new 7-stage dispatch lifecycle and legacy Firestore records */
export type BookingStatus = CanonicalBookingStatus | 'pending' | 'confirmed';

export interface StatusHistoryEntry {
  status: CanonicalBookingStatus;
  label: string;
  timestamp: string;
  actor: 'owner' | 'client' | 'system';
  note?: string;
}

export interface PendingQuoteUpdate {
  serviceId: string;
  quantity: number;
  notaryFee: number;
  travelFee: number;
  total: number;
  date: string;
  timeSlot: string;
  note?: string;
  sentAt: string;
  status: 'pending' | 'approved' | 'declined';
  respondedAt?: string;
}

export type EmailEventType =
  | 'booking_created'
  | 'inquiry_created'
  | 'quote_updated'
  | 'accepted'
  | 'en_route'
  | 'arrived'
  | 'completed'
  | 'chat_message'
  | 'cancelled';

export interface EmailDeliveryLogEntry {
  id: string;
  event: EmailEventType;
  to: string;
  subject: string;
  status: 'sent' | 'simulated_dev' | 'failed' | 'skipped_cooldown';
  resendMessageId?: string;
  error?: string;
  timestamp: string;
}

export interface BookingChatMessage {
  id: string;
  bookingId: string;
  senderRole: 'owner' | 'client';
  senderName: string;
  text: string;
  createdAt: string;
}

export interface Booking {
  id: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  serviceId: string;
  quantity: number;
  locationType: string;
  customAddress: string;
  distanceBracketId: string;
  customDistanceMiles?: number;
  date: string; // YYYY-MM-DD
  timeSlot: string;
  additionalNotes?: string;
  estimatedNotaryFee: number;
  estimatedTravelFee: number;
  estimatedTotal: number;
  status: BookingStatus;
  createdAt: string;
  // Upgraded Dispatch CRM, Quote Approval, Slot Locking & Audit fields
  slotLocked?: boolean;
  etaNote?: string;
  statusHistory?: StatusHistoryEntry[];
  pendingQuote?: PendingQuoteUpdate | null;
  emailLog?: EmailDeliveryLogEntry[];
  // Lightweight chat metadata synced on the booking doc (actual messages live in bookings/{id}/messages)
  lastMessageAt?: string;
  lastMessagePreview?: string;
  lastMessageSender?: 'owner' | 'client';
  unreadByOwnerCount?: number;
  unreadByClientCount?: number;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  createdAt: string;
}

export const STATUS_META: Record<
  CanonicalBookingStatus,
  {
    label: string;
    shortLabel: string;
    description: string;
    locksSlot: boolean;
  }
> = {
  pending_review: {
    label: 'Pending Review',
    shortLabel: 'Pending',
    description: 'Request received and awaiting notary confirmation.',
    locksSlot: false,
  },
  quote_sent: {
    label: 'Travel Quote Sent — Awaiting Client Approval',
    shortLabel: 'Quote Sent',
    description: 'Updated travel and notarial quote sent to client for approval.',
    locksSlot: false,
  },
  accepted: {
    label: 'Accepted & Slot Locked',
    shortLabel: 'Accepted',
    description: 'Appointment confirmed and hourly time slot locked.',
    locksSlot: true,
  },
  en_route: {
    label: 'Georgina is En Route',
    shortLabel: 'En Route',
    description: 'Your mobile notary is on the way to your location.',
    locksSlot: true,
  },
  arrived: {
    label: 'Arrived on Location',
    shortLabel: 'Arrived',
    description: 'Georgina has arrived at your signing location.',
    locksSlot: true,
  },
  completed: {
    label: 'Signing Completed — Official Receipt Sent',
    shortLabel: 'Completed',
    description: 'Notarization completed and Florida itemized receipt delivered.',
    locksSlot: false,
  },
  cancelled: {
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    description: 'Appointment cancelled and hourly time slot released.',
    locksSlot: false,
  },
};

export function normalizeBookingStatus(status: BookingStatus | undefined): CanonicalBookingStatus {
  if (!status) return 'pending_review';
  if (status === 'pending') return 'pending_review';
  if (status === 'confirmed') return 'accepted';
  return status;
}

export function isSlotLockedStatus(status: BookingStatus | undefined): boolean {
  const normalized = normalizeBookingStatus(status);
  return STATUS_META[normalized].locksSlot;
}

// Pricing Constants based on Florida Maximum Fees (Chapter 117, Florida Statutes)
export const NOTARY_SERVICES: NotaryService[] = [
  {
    id: 'acknowledgment',
    name: 'Acknowledgment',
    description: 'Declaring a signature was made willingly before the notary. Per notarial act.',
    fee: 10,
    feeLabel: '$10 per act',
    category: 'standard',
    iconName: 'FileCheck'
  },
  {
    id: 'jurat',
    name: 'Jurat (Oath/Affirmation with Signature)',
    description: 'Signing a document and swearing/affirming its truthfulness under oath. Per notarial act.',
    fee: 10,
    feeLabel: '$10 per act',
    category: 'standard',
    iconName: 'PenTool'
  },
  {
    id: 'oath_without_jurat',
    name: 'Oath or Affirmation (Without Jurat)',
    description: 'Administering a verbal oath or affirmation without a signature. Per notarial act.',
    fee: 10,
    feeLabel: '$10 per act',
    category: 'standard',
    iconName: 'FileSignature'
  },
  {
    id: 'certified_copy',
    name: 'Certified Copy of Original',
    description: 'Attesting that a copy is a true and accurate replication of an original (when authorized). Per act.',
    fee: 10,
    feeLabel: '$10 per act',
    category: 'standard',
    iconName: 'Copy'
  },
  {
    id: 'marriage',
    name: 'Solemnizing a Marriage',
    description: 'Performing a wedding ceremony as a authorized Florida public officer. Per ceremony.',
    fee: 30,
    feeLabel: '$30 per ceremony',
    category: 'special',
    iconName: 'Heart'
  }
];

export const TRAVEL_OPTIONS: TravelOption[] = [
  {
    id: 'home',
    name: 'Home',
    description: 'We come to your home so you can handle what matters most.',
    iconName: 'Home'
  },
  {
    id: 'office',
    name: 'Office',
    description: 'We come to your office to keep your business moving forward.',
    iconName: 'Briefcase'
  },
  {
    id: 'hospital',
    name: 'Hospital',
    description: 'We come to you or your loved one at the hospital when it matters most.',
    iconName: 'Activity'
  },
  {
    id: 'nursing_home',
    name: 'Nursing Home',
    description: 'We come to your loved one at the nursing home with care and respect.',
    iconName: 'Users'
  }
];

export const TRAVEL_BRACKETS: TravelBracket[] = [
  { id: 'under_10', milesRange: '0 - 10 Miles', fee: 25 },
  { id: '11_to_20', milesRange: '11 - 20 Miles', fee: 40 },
  { id: '21_to_30', milesRange: '21 - 30 Miles', fee: 50 },
  { id: '31_to_40', milesRange: '31 - 40 Miles', fee: 60 },
  { id: 'over_40', milesRange: '41+ Miles', fee: 60 } // Base $60 + $1.00 per mile
];

export type ScheduleStatus = 'home' | 'away' | 'unavailable';

export interface WeeklySchedule {
  [dayOfWeek: string]: {
    [timeSlot: string]: ScheduleStatus;
  };
}

/** Per-date manual slot blocks (e.g. "2026-12-20|10:00 AM": true) */
export type DateSlotBlocks = Record<string, boolean>;

export const ALL_TIME_SLOTS = [
  "12:00 AM", "1:00 AM", "2:00 AM", "3:00 AM", "4:00 AM", "5:00 AM",
  "6:00 AM", "7:00 AM", "8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM",
  "12:00 PM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM",
  "6:00 PM", "7:00 PM", "8:00 PM", "9:00 PM", "10:00 PM", "11:00 PM"
];

export const DAYS_OF_WEEK = [
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"
];

export const isTypicalWorkingHour = (day: string, slot: string): boolean => {
  // Typical working hours: Mon-Fri, 8:00 AM to 6:00 PM (inclusive)
  const isWeekend = day === 'Saturday' || day === 'Sunday';
  if (isWeekend) return false;

  const typicalSlots = [
    "8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
    "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM", "6:00 PM"
  ];
  return typicalSlots.includes(slot);
};

export const DEFAULT_WEEKLY_SCHEDULE: WeeklySchedule = DAYS_OF_WEEK.reduce((acc, day) => {
  acc[day] = {};
  ALL_TIME_SLOTS.forEach(slot => {
    // Weekdays standard typical hours default to 'home' (online booking), others default to 'away' (inquiry only)
    acc[day][slot] = isTypicalWorkingHour(day, slot) ? 'home' : 'away';
  });
  return acc;
}, {} as WeeklySchedule);
