import { TRAVEL_BRACKETS, type TravelBracket } from '../types';

export interface TripFeeCalculation {
  distanceMiles: number;
  billedMiles: number;
  durationMinutes: number | null;
  durationLabel: string | null;
  bracket: TravelBracket;
  travelFee: number;
  extraMilesOver40: number;
  rateBreakdown: string;
}

/**
 * Maps one-way driving distance (miles) from the private Eagle Lake, FL home base
 * to NotarEez's published travel fee brackets:
 *  - 0–10 miles: $25
 *  - 11–20 miles: $40
 *  - 21–30 miles: $50
 *  - 31–40 miles: $60
 *  - 41+ miles: $60 base + $1.00 per additional mile over 40
 */
export function calculateTravelFeeFromMiles(
  rawMiles: number,
  durationSeconds?: number | null,
): TripFeeCalculation {
  const safeMiles = Math.max(0, Number.isFinite(rawMiles) ? rawMiles : 0);
  const distanceMiles = Math.round(safeMiles * 10) / 10;

  let bracketId: string;
  let billedMiles = Math.max(1, Math.round(distanceMiles));
  let travelFee: number;
  let extraMilesOver40 = 0;
  let rateBreakdown: string;

  if (distanceMiles <= 10) {
    bracketId = 'under_10';
    travelFee = 25;
    rateBreakdown = '0–10 miles flat mobile travel tier ($25.00)';
  } else if (distanceMiles <= 20) {
    bracketId = '11_to_20';
    travelFee = 40;
    rateBreakdown = '11–20 miles mobile travel tier ($40.00)';
  } else if (distanceMiles <= 30) {
    bracketId = '21_to_30';
    travelFee = 50;
    rateBreakdown = '21–30 miles mobile travel tier ($50.00)';
  } else if (distanceMiles <= 40) {
    bracketId = '31_to_40';
    travelFee = 60;
    rateBreakdown = '31–40 miles mobile travel tier ($60.00)';
  } else {
    bracketId = 'over_40';
    billedMiles = Math.max(41, Math.round(distanceMiles));
    extraMilesOver40 = Math.max(1, billedMiles - 40);
    travelFee = 60 + extraMilesOver40 * 1.0;
    rateBreakdown = `$60.00 base (first 40 mi) + $${extraMilesOver40}.00 (${extraMilesOver40} additional mi @ $1.00/mi)`;
  }

  const bracket =
    TRAVEL_BRACKETS.find((b) => b.id === bracketId) || TRAVEL_BRACKETS[0];

  let durationMinutes: number | null = null;
  let durationLabel: string | null = null;
  if (typeof durationSeconds === 'number' && Number.isFinite(durationSeconds) && durationSeconds > 0) {
    durationMinutes = Math.max(1, Math.round(durationSeconds / 60));
    if (durationMinutes >= 60) {
      const hrs = Math.floor(durationMinutes / 60);
      const mins = durationMinutes % 60;
      durationLabel = mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
    } else {
      durationLabel = `${durationMinutes} min`;
    }
  }

  return {
    distanceMiles,
    billedMiles,
    durationMinutes,
    durationLabel,
    bracket,
    travelFee,
    extraMilesOver40,
    rateBreakdown,
  };
}

/**
 * Parses a freeform US address string into best-effort street / city / zip fields
 * for prefilling BookingWizard Step 2.
 */
export function parseAddressParts(fullAddress: string): {
  streetAddress: string;
  city: string;
  zipCode: string;
} {
  const trimmed = fullAddress.trim();
  const zipMatch = trimmed.match(/\b(\d{5})(?:-\d{4})?\b/);
  const zipCode = zipMatch ? zipMatch[1] : '';

  const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    const streetAddress = parts[0];
    const secondPart = parts[1].replace(/\bFL\b|\bFlorida\b|\d{5}(?:-\d{4})?/gi, '').trim();
    return {
      streetAddress,
      city: secondPart,
      zipCode,
    };
  }

  return {
    streetAddress: trimmed,
    city: '',
    zipCode,
  };
}
