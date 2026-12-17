import type { TripFeeCalculation } from '../utils/tripFeeCalculator';

export interface TripDistanceResponse {
  destination: string;
  calculation: TripFeeCalculation;
}

const clientTripCache = new Map<string, TripDistanceResponse>();

/**
 * Requests driving mileage and NotarEez travel fee calculation from our server-side
 * /api/calculate-trip route (keeping the dispatch home base address completely private).
 * Deduplicates identical destination lookups and halts without retrying on 400/403/429.
 */
export async function fetchTripDistanceQuote(
  destinationAddress: string,
): Promise<TripDistanceResponse> {
  const normalized = destinationAddress.replace(/[\r\n\t]+/g, ' ').trim();
  if (!normalized || normalized.length < 3) {
    throw new Error('Please enter a street address, city, or ZIP code to calculate mileage.');
  }

  const cacheKey = normalized.toLowerCase().replace(/\s+/g, ' ');
  const cached = clientTripCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const response = await fetch('/api/calculate-trip', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ destination: normalized }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    destination?: string;
    calculation?: TripFeeCalculation;
    error?: string;
  };

  if (!response.ok || !payload.calculation) {
    throw new Error(
      payload.error ||
        'Unable to calculate driving distance right now. Please check the address or pick a distance bracket manually.',
    );
  }

  const result: TripDistanceResponse = {
    destination: payload.destination || normalized,
    calculation: payload.calculation,
  };

  clientTripCache.set(cacheKey, result);
  return result;
}
