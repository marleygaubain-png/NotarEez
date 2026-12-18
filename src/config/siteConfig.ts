import { NOTARY_SERVICES, TRAVEL_BRACKETS, TRAVEL_OPTIONS } from '../types';

export type CustomerTabKey =
  | 'home'
  | 'services'
  | 'book-now'
  | 'appointments'
  | 'service-area'
  | 'meet-notary'
  | 'faq'
  | 'testimonials'
  | 'contact'
  | 'privacy'
  | 'terms';

export type StepIconKey =
  | 'calendar'
  | 'clipboard'
  | 'check'
  | 'truck'
  | 'shield'
  | 'sparkles'
  | 'award'
  | 'clock'
  | 'map-pin'
  | 'scale';

export interface NotaryPackageConfig {
  id: string;
  serviceId: string;
  name: string;
  price: number;
  priceSubtext: string;
  badgeText: string;
  popular: boolean;
  description: string;
  shortPerks: string;
  features: string[];
  footnote: string;
}

export interface ServiceAreaRegionConfig {
  title: string;
  rangeLabel: string;
  estimatedBracketId: string;
  estimatedTravelLabel: string;
  cities: string[];
  outsideNote?: string;
}

export interface HowItWorksStepConfig {
  number: string;
  title: string;
  description: string;
  icon: StepIconKey;
}

export interface FaqItemConfig {
  question: string;
  answer: string;
}

export interface ClientReview {
  id: string;
  name: string;
  city: string;
  serviceType: string;
  rating: number;
  comment: string;
  createdAt: string;
  verified?: boolean;
}

export interface SavedSigningProfile {
  id: string;
  label: string;
  locationType: string;
  streetAddress: string;
  city: string;
  zipCode: string;
  distanceBracketId: string;
  defaultServiceId: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  notes?: string;
  createdAt: string;
}

export interface CustomerNotification {
  id: string;
  bookingId: string;
  title: string;
  message: string;
  type: 'booking' | 'status' | 'inquiry' | 'message';
  timestamp: number;
  unread: boolean;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

export interface BookingPrefill {
  serviceId?: string;
  quantity?: number;
  locationType?: string;
  streetAddress?: string;
  city?: string;
  zipCode?: string;
  distanceBracketId?: string;
  customDistanceMiles?: number;
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  additionalNotes?: string;
}

export const siteConfig = {
  brand: {
    name: 'NotarEez',
    legalSuffix: 'Signing Services',
    fullName: 'NotarEez Signing Services',
    monogram: 'NE',
    confirmationCodePrefix: 'BK',
    tagline: 'Notarizing Made Eez.',
    signatureQuote: 'Sealing Your Most Important Moments with Care and Confidence.',
    serviceCategory: 'Central Florida Commissioned Mobile Notary',
    serviceNoun: 'mobile notarization',
    serviceNounPlural: 'mobile notarizations',
    logoUrl: '/assets/aistudio/Gemini_Generated_Image_1eecddad95dd2b62_f33fd82c.png',
    faviconUrl: '/assets/aistudio/Gemini_Generated_Image_31206dcef46f09dd_f66a6dd5.png',
    introVideoUrl: '/assets/aistudio/gemini_generated_video_434f7ed6_946eb1f4.mp4',
    enableIntroVideo: true,
    phoneDisplay: '407-864-0625',
    phoneFormatted: '(407) 864-0625',
    phoneHref: 'tel:4078640625',
    phoneLabel: 'Direct Line',
    phoneSubtext: 'Email & Website Push Updates · Urgent Call Support',
    email: 'notareezsigning@gmail.com',
    leadNotaryName: 'Georgina Aubain',
    leadNotaryTitle: 'Owner, Florida Commissioned Notary Public & NNA Certified Notary Signing Agent',
    leadNotaryCredentials: 'NNA Certified & Background Screened · Bonded · E&O Insured · Ch. 117 Compliant',
    leadNotaryStats: 'Serving Central Florida · Anywhere · Anytime',
    leadNotaryBio: [
      "Hi, I'm Georgina Aubain, Owner of NotarEez Signing Services. As a Florida Commissioned Mobile Notary Public and NNA Certified & Background Screened Notary Signing Agent, I understand that real estate closings, legal documents, and financial transactions require precision and calm guidance.",
      'My absolute priority is delivering seamless, stress-free, and legally compliant notarizations on your schedule. Whether you need a title closing package, refinance, HELOC, power of attorney, hospital bedside affidavit, or a marriage ceremony solemnized, I am here to help.',
      'We come directly to your home, corporate office, hospital bedside, or nursing home with patience, care, and respect—following Chapter 117 of the Florida Statutes on every single signature.',
    ],
    statuteNotice:
      'Notary public services are performed in accordance with Chapter 117 of the Florida Statutes. Mobile travel fees are calculated automatically by driving mileage from our Eagle Lake, FL dispatch area.',
    attribution: {
      enabled: true,
      prefixText: 'Crafted by',
      agencyName: 'Aubain Design & Digital',
      label: 'Crafted by Aubain Design & Digital',
      url: 'https://aubaindesign.com',
    },
  },

  theme: {
    colors: {
      primary: '#B58B2E',
      primaryHover: '#8C681B',
      primaryLight: '#F3D98B',
      secondary: '#0F131B',
      secondaryHover: '#07090D',
      secondaryLight: '#1A212E',
      accent: '#D4B46A',
      background: '#F4F0E6',
      surface: '#FFFDF9',
      surfaceMuted: '#EFE9DA',
      textPrimary: '#12161E',
      textSecondary: '#4A5260',
      textOnPrimary: '#120E06',
      textOnSecondary: '#F7F4EC',
      border: '#D8C496',
      borderStrong: '#9E7B34',
      success: '#047857',
      successSurface: '#ECFDF5',
      successBorder: '#A7F3D0',
      warning: '#9A640A',
      warningSurface: '#FFFBEB',
      warningBorder: '#FDE68A',
      error: '#B91C1C',
      errorSurface: '#FEF2F2',
      errorBorder: '#FECACA',
      info: '#1D4ED8',
      infoSurface: '#EFF6FF',
      infoBorder: '#BFDBFE',
    },
    fonts: {
      heading: '"Cinzel", Georgia, serif',
      condensed: '"Plus Jakarta Sans", system-ui, sans-serif',
      body: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
      mono: '"JetBrains Mono", ui-monospace, monospace',
    },
    borderRadius: {
      button: '0.75rem',
      card: '1rem',
      input: '0.5rem',
    },
    effects: {
      enableMetallic3D: true,
      enableGlowEffects: true,
    },
  },

  seo: {
    title: 'NotarEez Signing Services | Central Florida Mobile Notary',
    description:
      'Professional mobile notary services in Central Florida by Georgina Aubain, featuring Florida Chapter 117 statutory rates, automatic mileage-based travel fee calculation, and online appointment booking.',
    ogTitle: 'NotarEez Signing Services | Central Florida Mobile Notary',
    ogDescription:
      'Sealing Your Most Important Moments with Care and Confidence. Mobile notary services at your home, office, hospital, or nursing home across Central Florida.',
  },

  navigation: {
    homeLabel: 'Home',
    howItWorksLabel: 'How It Works',
    servicesLabel: 'Services & Rates',
    bookNowLabel: 'Book Online',
    testimonialsLabel: 'Reviews & Info',
    primaryCtaLabel: 'Book Online Now',
    secondaryCtaLabel: 'View Statutory Rates',
    accountLabel: 'My Account',
  },

  hero: {
    eyebrow: 'Central Florida Commissioned Mobile Notary',
    headlinePrimary: 'Need a Mobile Notary?',
    headlineAccent: 'Anywhere. Anytime. Your Convenience.',
    subheadline:
      'Sealing Your Most Important Moments with Care and Confidence. Commissioned, bonded, and insured mobile notary services delivered directly to your home, office, hospital room, or nursing home across Central Florida.',
    trustBadges: [
      'Florida Ch. 117 Compliant',
      'NNA Certified & Background Screened',
      'Bonded',
      'E&O Insured',
    ],
    proofStats: [
      { value: '$10 / $30', label: 'FL Statutory Rates' },
      { value: '4 Venues', label: 'Home · Office · Care' },
      { value: '24-Hour', label: 'Flexible Availability' },
    ],
  },

  packages: [
    {
      id: 'standard-mobile-notary',
      serviceId: 'acknowledgment',
      name: 'Standard Mobile Notarization',
      price: 10,
      priceSubtext: 'per Florida statutory act (+ travel)',
      badgeText: 'Most Popular',
      popular: true,
      description:
        'Acknowledgments, Jurats, Oaths/Affirmations, and Certified Copies notarized accurately at your home, office, or preferred Central Florida location.',
      shortPerks: 'Florida Chapter 117 statutory rate · Mobile travel starting at $25 (0–10 mi)',
      features: [
        'Acknowledgments, Jurats, Oaths & Certified Copies ($10 per statutory act)',
        'Direct mobile arrival at your Home, Corporate Office, or Custom Location',
        'Thorough identity verification & Chapter 117 Florida Statutes compliance',
        'Automatic distance-based mobile travel fee starting at $25 (0–10 miles)',
        'Same-day, evening, and weekend appointments available upon request',
      ],
      footnote:
        'Statutory notarial fee is $10 per act per Florida Statutes Chapter 117. Mobile travel fees are calculated separately by driving mileage from our Eagle Lake, FL dispatch area.',
    },
    {
      id: 'hospital-nursing-care',
      serviceId: 'jurat',
      name: 'Hospital & Care Facility Signing',
      price: 10,
      priceSubtext: 'per Florida statutory act (+ travel)',
      badgeText: 'Compassionate Bedside Care',
      popular: false,
      description:
        'Patient, respectful mobile notarization at hospital rooms, assisted living, and nursing homes for Powers of Attorney, Healthcare Directives, and Affidavits.',
      shortPerks: 'Priority bedside scheduling · Careful, unhurried signer guidance',
      features: [
        'Bedside mobile notarization at Central Florida hospitals & nursing homes',
        'Powers of Attorney, Advance Healthcare Directives, Wills & Affidavits',
        'Patient, respectful verification tailored for seniors and recovering patients',
        'Flexible urgent, after-hours, and weekend scheduling via direct inquiry',
        'Direct coordination with family members or care coordinators via email & portal messaging',
      ],
      footnote:
        'Signer must be alert, willing, and able to communicate directly with the notary, with valid government-issued photo ID per Florida law.',
    },
    {
      id: 'marriage-solemnization',
      serviceId: 'marriage',
      name: 'Solemnizing a Marriage',
      price: 30,
      priceSubtext: 'per ceremony (+ travel)',
      badgeText: 'Authorized Florida Officer',
      popular: false,
      description:
        'Perform and officially certify your marriage ceremony anywhere in Central Florida as an authorized Florida Notary Public officer.',
      shortPerks: 'Official Florida marriage license execution & ceremony at your chosen venue',
      features: [
        'Authorized Florida Notary Public marriage solemnization ($30 statutory fee)',
        'Mobile ceremonies at homes, parks, venues, courtyards, or private gatherings',
        'Careful verification and completion of your official Florida Marriage License',
        'Prompt guidance for returning your executed license to the County Clerk',
        'Automatic distance-based mobile travel fee calculated for your Central Florida ceremony venue',
      ],
      footnote:
        'Couples must obtain a valid Florida Marriage License from a Clerk of Court prior to the ceremony date.',
    },
  ] as NotaryPackageConfig[],

  services: NOTARY_SERVICES,
  travelOptions: TRAVEL_OPTIONS,
  travelBrackets: TRAVEL_BRACKETS,

  copy: {
    howItWorksEyebrow: 'Florida Chapter 117 Standards',
    howItWorksTitle: 'Executive Care for Every Signature',
    howItWorksSubtitle:
      'Sealing Your Most Important Moments with Care and Confidence — transparent statutory fees, direct communication, and punctual arrival wherever you need us.',
    howItWorksSteps: [
      {
        number: '01',
        title: 'Professional & Insured',
        description:
          'Fully commissioned, bonded, and error-and-omission insured. Count on meticulous, error-free legal compliance on every notarization.',
        icon: 'shield',
      },
      {
        number: '02',
        title: 'Reliable & Punctual',
        description:
          'Dependable, responsive, and detail-oriented. Trusted across Central Florida to get sensitive legal and family signings done right the first time.',
        icon: 'award',
      },
      {
        number: '03',
        title: 'Convenient Mobile Arrival',
        description:
          'We come to you—meet at your home, corporate office, hospital bedside, nursing home, or any custom Central Florida location.',
        icon: 'map-pin',
      },
      {
        number: '04',
        title: 'Transparent Statutory Fees',
        description:
          'Standard Florida Chapter 117 rates ($10 per act / $30 marriage) plus automatic mileage-based mobile travel fees calculated upfront.',
        icon: 'scale',
      },
    ] as HowItWorksStepConfig[],
    faq: [
      {
        question: 'How are NotarEez fees calculated under Florida law?',
        answer:
          'NotarEez follows Chapter 117 of the Florida Statutes: $10 per notarial act (Acknowledgment, Jurat, Oath/Affirmation, or Certified Copy) and $30 for solemnizing a marriage. Mobile travel fees are calculated separately based on driving mileage starting at $25 (0–10 miles).',
      },
      {
        question: 'How are mobile travel fees calculated?',
        answer:
          'Mobile travel fees are calculated automatically from driving mileage based on our Eagle Lake, FL dispatch area: $25 (0–10 mi), $40 (11–20 mi), $50 (21–30 mi), $60 (31–40 mi), and $60 + $1/mi for trips over 40 miles. Enter your address in the calculator or during booking to see your exact mileage and fee instantly.',
      },
      {
        question: 'What identification do signers need to bring?',
        answer:
          'Each signer must be physically present and provide a valid, unexpired government-issued photo ID (such as a Florida Driver License, State ID card, U.S. Passport, or U.S. Military ID). Please do not sign your documents before Georgina arrives—especially Jurats or sworn affidavits.',
      },
      {
        question: 'Do you travel to hospitals, nursing homes, and assisted living facilities?',
        answer:
          'Yes! Georgina regularly travels to Central Florida hospitals, rehabilitation centers, and nursing homes for urgent Powers of Attorney, Healthcare Directives, and family documents. Signers must be alert, willing, and able to communicate directly with the notary.',
      },
      {
        question: 'Are same-day, evening, or weekend appointments available?',
        answer:
          'Yes. Standard weekday slots (Mon–Fri, 8:00 AM–6:00 PM) when Georgina is available can be booked online immediately. After-hours, weekend, or special-schedule slots are submitted as priority inquiries (with your client account login) so Georgina can confirm timing and travel directly via email, live portal chat, and website push notifications.',
      },
      {
        question: 'Can a notary give legal advice or tell me which document I need?',
        answer:
          'Under Florida law, a Notary Public is an impartial public officer—not an attorney—and cannot draft legal documents or advise you on which type of notarial certificate (Acknowledgment vs. Jurat) to choose. If your document does not specify one, please confirm with the issuing agency or your attorney prior to our appointment.',
      },
    ] as FaqItemConfig[],
    workmanshipGuarantee: {
      title: 'Florida Chapter 117 Commissioned & Insured Assurance',
      description:
        'Every notarization is performed strictly in accordance with Florida Statutes Chapter 117 by a commissioned, bonded, and E&O-insured mobile notary.',
    },
  },

  serviceArea: {
    publicRegionSummary: 'Central Florida & Surrounding Communities',
    publicRegionLabel: 'Central Florida Mobile Dispatch',
    hubLabel: 'Eagle Lake, FL',
    hubCity: 'Eagle Lake',
    hubState: 'FL',
    travelDisclaimer:
      'Mobile travel fees are calculated automatically by driving mileage from our Eagle Lake, FL dispatch area using our published distance brackets ($25 up to 10 mi, $40 for 11–20 mi, $50 for 21–30 mi, $60 for 31–40 mi, and $60 + $1/mi over 40 mi).',
    regions: [
      {
        title: 'Eagle Lake & Polk Core Hub',
        rangeLabel: '0–10 Mi · $25 Tier',
        estimatedBracketId: 'under_10',
        estimatedTravelLabel: '$25 Flat Tier',
        cities: [
          'Eagle Lake',
          'Winter Haven',
          'Bartow',
          'Auburndale',
          'Lake Alfred',
          'Cypress Gardens',
        ],
      },
      {
        title: 'Greater Lakeland & East Polk',
        rangeLabel: '11–20 Mi · $40 Tier',
        estimatedBracketId: '11_to_20',
        estimatedTravelLabel: '$40 Flat Tier',
        cities: [
          'Lakeland',
          'Haines City',
          'Lake Wales',
          'Dundee',
          'Mulberry',
          'Davenport',
        ],
      },
      {
        title: 'Kissimmee & South Orlando Corridor',
        rangeLabel: '21–40 Mi · $50–$60 Tier',
        estimatedBracketId: '21_to_30',
        estimatedTravelLabel: '$50–$60 Tier',
        cities: [
          'Kissimmee',
          'Celebration',
          'ChampionsGate',
          'Poinciana',
          'Lake Nona',
          'St. Cloud',
        ],
      },
      {
        title: 'Orlando, Winter Park & Extended Central FL',
        rangeLabel: '41+ Mi · $60 + $1/mi',
        estimatedBracketId: 'over_40',
        estimatedTravelLabel: '$60 + $1/mi',
        cities: [
          'Orlando',
          'Winter Park',
          'Sanford',
          'Altamonte Springs',
          'Clermont',
          'Maitland',
        ],
        outsideNote:
          'Need a mobile notary outside these listed cities? Enter your exact Central Florida address in the mileage calculator above or during booking to calculate your distance and travel fee automatically.',
      },
    ] as ServiceAreaRegionConfig[],
  },

  defaultReviews: [
    {
      id: 'rev-seed-1',
      name: 'Melissa R.',
      city: 'Winter Haven, FL',
      serviceType: 'Hospital Bedside Power of Attorney',
      rating: 5,
      comment:
        'Georgina came directly to our family member’s hospital room on short notice with so much patience and professionalism. Every signature and witness detail was handled seamlessly.',
      createdAt: '2026-09-14T15:00:00.000Z',
      verified: true,
    },
    {
      id: 'rev-seed-2',
      name: 'David T.',
      city: 'Orlando, FL',
      serviceType: 'Acknowledgment — Real Estate Deed',
      rating: 5,
      comment:
        'Punctual, clear about Florida statutory rates and travel fees upfront via email, and met us right at our conference room during lunch. Truly notarizing made easy.',
      createdAt: '2026-10-02T18:30:00.000Z',
      verified: true,
    },
    {
      id: 'rev-seed-3',
      name: 'Carmen & Luis M.',
      city: 'Kissimmee, FL',
      serviceType: 'Solemnizing a Marriage',
      rating: 5,
      comment:
        'Georgina officiated our intimate family ceremony at home and walked us through every step of our Florida marriage license. Warm, organized, and unforgettable.',
      createdAt: '2026-10-21T12:15:00.000Z',
      verified: true,
    },
  ] as ClientReview[],
};

export default siteConfig;
