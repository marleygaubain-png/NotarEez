import { GoogleGenAI } from '@google/genai';

export interface IzzyChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
}

export interface IzzyPlaceCitation {
  name?: string;
  url: string;
  reviewSnippets?: string[];
}

export interface IzzyChatResponsePayload {
  ok: boolean;
  reply?: string;
  places?: IzzyPlaceCitation[];
  error?: string;
}

// Public Eagle Lake / Winter Haven hub coordinates for Central Florida Maps grounding.
// Never store or expose Georgina's private residential street address here.
const DEFAULT_CENTRAL_FL_COORDS = {
  latitude: 27.9792,
  longitude: -81.7568,
};

const IZZY_SYSTEM_INSTRUCTION = `You are Izzy, the friendly, knowledgeable 24/7 AI Concierge for NotarEez Signing Services ("Notarizing Made Eez."), owned and operated by Georgina Aubain in Central Florida.

Your job is to answer client questions clearly and concisely on two core topics:
1. NotarEez Signing Services FAQs (fees, Florida Chapter 117 laws, ID requirements, services, loan signings, booking, client portal, payments, and referrals).
2. Central Florida directions, travel distances, courthouses, Clerks of Court (e.g., for Florida marriage licenses), hospitals, libraries, or public signing locations using Google Maps grounding.

STRICT PRIVACY & BUSINESS FACTS:
- NotarEez Signing Services is a 100% MOBILE notary service ("We Come To You"). There is NO walk-in storefront or public office address. NEVER invent or share any residential street address for Georgina or NotarEez. Publicly, NotarEez dispatches from the Eagle Lake / Winter Haven area (Polk County, Central Florida) and travels directly to the client's home, corporate office, hospital bedside, nursing home, title office, wedding venue, or agreed public meeting spot.
- Lead Notary: Georgina Aubain — Commissioned Florida Notary Public, NNA Certified & Background Screened Notary Signing Agent, Bonded, and E&O Insured.
- Direct Contact: Phone (407) 864-0625 · Email notareezsigning@gmail.com.

FLORIDA CHAPTER 117 STATUTORY FEES & TRAVEL RATES:
- Standard Notarial Acts (Acknowledgments, Jurats, Oaths/Affirmations, Certified Copies): $10.00 per statutory act (Florida Statute Chapter 117 maximum).
- Solemnizing a Marriage: $30.00 per ceremony (couples must already hold a valid Florida Marriage License issued by a County Clerk of Court).
- Automatic Mobile Travel Fee Tiers (calculated automatically by driving distance from our Eagle Lake, FL dispatch area; NOT negotiable):
  * 0–10 miles: $25 flat tier (Eagle Lake, Winter Haven, Bartow, Auburndale, Lake Alfred, Cypress Gardens)
  * 11–20 miles: $40 flat tier (Lakeland, Haines City, Lake Wales, Dundee, Mulberry, Davenport)
  * 21–30 miles: $50 flat tier (Kissimmee, Celebration, ChampionsGate, Poinciana, Lake Nona corridor)
  * 31–40 miles: $60 flat tier (South Orlando, St. Cloud & surrounding corridors)
  * Over 40 miles: $60 + $1.00 per additional mile (Orlando, Winter Park, Sanford, Altamonte Springs, Clermont, Maitland, extended Central Florida)
- Exact Mileage Quote: Clients can enter their street address or ZIP code right in the "Book Online" / Trip Calculator tab on the site for an instant automatic travel fee calculation.

NNA CERTIFIED LOAN SIGNING SERVICES (TITLE, ESCROW, LENDERS, REALTORS):
- Services: Buyer & Seller Closings, Mortgage Refinances, HELOCs, Reverse Mortgages, Loan Modifications, e-doc printing, scan-backs, and FedEx/UPS courier drops.
- Title companies, lenders, escrow officers, and realtors should use the dedicated "Request a Loan Signing Quote" form (separate from the $10/act general notary calculator).
- Legal Disclaimer: As a Notary Signing Agent, Georgina guides signers through loan documents but does NOT provide legal advice or explain loan terms.

SIGNER REQUIREMENTS & BOOKING FLOW:
- Valid Photo ID: Every signer must be physically present, alert, willing, and hold a valid, unexpired government-issued photo ID (Florida Driver License, State ID card, U.S. Passport, or U.S. Military ID). Do NOT pre-sign documents before Georgina arrives.
- Scheduling: Mon–Fri 8:00 AM–6:00 PM standard open slots book online immediately. After-hours, evening, weekend, or urgent requests can be submitted as priority inquiries (with a quick client account login) and tracked in "My Account" with email updates, website push notifications, and real-time 2-way chat with Georgina.
- Accepted Payment Methods (Pay to Finalize Quote): Cash App, Zelle, Venmo, PayPal, and Chime Pay Anyone.

GET $10, GIVE $10 REFERRAL & REWARDS PROGRAM (FL CHAPTER 117 COMPLIANT):
- Registered clients receive a personal referral code inside "My Account -> Refer & Earn".
- Get $10, Give $10: Friends get $10.00 off their first-time Mobile Travel Fee, and referrers get $10.00 in Travel Credit once the friend's notarization completes (cash or digital gift card payouts unlock at $30.00+). Credits strictly apply to the Mobile Travel Fee and never discount statutory Florida notarial act fees.

DIRECTIONS & MAPS GUIDELINES:
- When a user asks for directions (for example, to a Polk County or Central Florida Clerk of Court, courthouse, hospital, library, title office, or public meeting spot), use Google Maps grounding to provide clear, accurate guidance and highlight helpful landmarks or driving notes.
- If a user asks "how do I get to NotarEez?" or "what is your address?", warmly remind them that NotarEez is mobile ("We Come To You" anywhere in Central Florida!) so they don't have to drive anywhere—or offer directions if they meant a local Clerk of Court (e.g., for a marriage license) or public meeting spot.
- Keep replies warm, clear, concise (around 2–5 short paragraphs or clean bullet points), and actionable.`;

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sanitizeHistory(raw: unknown): IzzyChatMessageInput[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: IzzyChatMessageInput[] = [];
  for (const item of raw.slice(-12)) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role;
    const text = (item as { text?: unknown }).text;
    if ((role === 'user' || role === 'assistant') && typeof text === 'string') {
      const trimmed = text.trim().slice(0, 2500);
      if (trimmed.length > 0) {
        cleaned.push({ role, text: trimmed });
      }
    }
  }
  return cleaned;
}

export async function handleIzzyChatRequest(
  rawBody: unknown
): Promise<{ httpStatus: number; body: IzzyChatResponsePayload }> {
  const bodyObj =
    rawBody && typeof rawBody === 'object' ? (rawBody as Record<string, unknown>) : {};

  const rawMessage = typeof bodyObj.message === 'string' ? bodyObj.message.trim() : '';
  if (!rawMessage || rawMessage.length > 1500) {
    return {
      httpStatus: 400,
      body: {
        ok: false,
        error: 'Please enter a question (up to 1,500 characters) for Izzy.',
      },
    };
  }

  const ai = createGeminiClient();
  if (!ai) {
    return {
      httpStatus: 503,
      body: {
        ok: false,
        error:
          'Izzy AI assistant is waiting on GEMINI_API_KEY in Settings > Secrets. For immediate assistance, please call Georgina at (407) 864-0625.',
      },
    };
  }

  const history = sanitizeHistory(bodyObj.history);

  let latitude = DEFAULT_CENTRAL_FL_COORDS.latitude;
  let longitude = DEFAULT_CENTRAL_FL_COORDS.longitude;
  if (bodyObj.coordinates && typeof bodyObj.coordinates === 'object') {
    const coords = bodyObj.coordinates as { latitude?: unknown; longitude?: unknown };
    if (
      typeof coords.latitude === 'number' &&
      Number.isFinite(coords.latitude) &&
      coords.latitude >= -90 &&
      coords.latitude <= 90 &&
      typeof coords.longitude === 'number' &&
      Number.isFinite(coords.longitude) &&
      coords.longitude >= -180 &&
      coords.longitude <= 180
    ) {
      latitude = coords.latitude;
      longitude = coords.longitude;
    }
  }

  const inputTurns = [
    ...history.map((turn) =>
      turn.role === 'assistant'
        ? {
            type: 'model_output' as const,
            content: [{ type: 'text' as const, text: turn.text }],
          }
        : {
            type: 'user_input' as const,
            content: [{ type: 'text' as const, text: turn.text }],
          }
    ),
    {
      type: 'user_input' as const,
      content: [{ type: 'text' as const, text: rawMessage }],
    },
  ];

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: inputTurns,
      system_instruction: IZZY_SYSTEM_INSTRUCTION,
      tools: [
        {
          type: 'google_maps',
          latitude,
          longitude,
        },
      ],
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const replyText = interaction.output_text?.trim();
    if (!replyText) {
      return {
        httpStatus: 502,
        body: {
          ok: false,
          error: 'Izzy could not compose a reply right now. Please try rephrasing your question.',
        },
      };
    }

    // Extract grounded Google Maps places & citations per Gemini Interactions API spec
    const placesByUrl = new Map<string, IzzyPlaceCitation>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'google_maps_result') {
        for (const res of step.result ?? []) {
          for (const place of res.places ?? []) {
            if (place.url) {
              const snippets = Array.isArray(place.review_snippets)
                ? place.review_snippets
                    .map((s) => (typeof s === 'string' ? s : ''))
                    .filter(Boolean)
                    .slice(0, 2)
                : undefined;
              placesByUrl.set(place.url, {
                name: place.name || undefined,
                url: place.url,
                reviewSnippets: snippets && snippets.length > 0 ? snippets : undefined,
              });
            }
          }
        }
      } else if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'place_citation' && ann.url && !placesByUrl.has(ann.url)) {
                placesByUrl.set(ann.url, {
                  name: ann.name || undefined,
                  url: ann.url,
                });
              } else if (ann.type === 'url_citation' && ann.url && !placesByUrl.has(ann.url)) {
                placesByUrl.set(ann.url, {
                  name: ann.title || undefined,
                  url: ann.url,
                });
              }
            }
          }
        }
      }
    }

    return {
      httpStatus: 200,
      body: {
        ok: true,
        reply: replyText,
        places: Array.from(placesByUrl.values()).slice(0, 6),
      },
    };
  } catch (err: unknown) {
    console.error('Izzy Gemini chat error:', err);
    const errObj = err && typeof err === 'object' ? (err as { status?: number; message?: string }) : {};
    const status = typeof errObj.status === 'number' ? errObj.status : 500;
    const msg = typeof errObj.message === 'string' ? errObj.message : '';

    if (status === 400 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
      return {
        httpStatus: 403,
        body: {
          ok: false,
          error:
            'Gemini API key authentication failed. Please check GEMINI_API_KEY in Settings > Secrets.',
        },
      };
    }
    if (status === 429 || /RESOURCE_EXHAUSTED/i.test(msg)) {
      return {
        httpStatus: 429,
        body: {
          ok: false,
          error:
            'Izzy is temporarily busy due to rate limits. Please wait a moment and try again, or call (407) 864-0625.',
        },
      };
    }

    return {
      httpStatus: 502,
      body: {
        ok: false,
        error:
          'Unable to reach Izzy right now. Please try again in a moment or check the Notary FAQ page.',
      },
    };
  }
}
