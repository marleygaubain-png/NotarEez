import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { calculateTravelFeeFromMiles, type TripFeeCalculation } from './src/utils/tripFeeCalculator.ts';
import { handleSendEmailRequest } from './api/lib/resendEmailEngine.ts';
import { handleIzzyChatRequest } from './api/lib/izzyChatEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Private dispatch home base — kept strictly server-side and NEVER sent to the browser or rendered on the site.
const PRIVATE_HOME_BASE_ADDRESS =
  process.env.HOME_BASE_ADDRESS?.trim() || '2406 Taloncrest Ct, Eagle Lake, FL 33839';

const ROUTES_API_ENDPOINT =
  'https://routes.googleapis.com/directions/v2:computeRoutes';
const GMP_SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

interface CachedTripEntry {
  expiresAt: number;
  payload: {
    destination: string;
    calculation: TripFeeCalculation;
  };
}

// Short-lived in-memory request deduplication cache (15 minutes, max 200 entries)
const tripCache = new Map<string, CachedTripEntry>();
const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;

function parseDurationSeconds(durationStr: unknown): number | null {
  if (typeof durationStr !== 'string') return null;
  const match = durationStr.match(/^(\d+(?:\.\d+)?)s$/);
  if (!match) return null;
  return Number(match[1]);
}

function getCachedTrip(key: string): CachedTripEntry['payload'] | null {
  const entry = tripCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    tripCache.delete(key);
    return null;
  }
  return entry.payload;
}

function setCachedTrip(key: string, payload: CachedTripEntry['payload']) {
  if (tripCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = tripCache.keys().next().value;
    if (oldestKey) tripCache.delete(oldestKey);
  }
  tripCache.set(key, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    payload,
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/izzy-chat', async (req, res) => {
    try {
      const { httpStatus, body } = await handleIzzyChatRequest(req.body);
      res.status(httpStatus).json(body);
    } catch (err) {
      console.error('Unhandled /api/izzy-chat error:', err);
      res.status(500).json({
        ok: false,
        error: 'Internal assistant error.',
      });
    }
  });

  app.post('/api/send-email', async (req, res) => {
    try {
      const { httpStatus, body } = await handleSendEmailRequest(req.body);
      res.status(httpStatus).json(body);
    } catch (err) {
      console.error('Unhandled /api/send-email error:', err);
      res.status(500).json({
        ok: false,
        simulated: false,
        results: [],
        error: 'Internal email dispatch error.',
      });
    }
  });

  app.post('/api/calculate-trip', async (req, res) => {
    const rawDestination =
      typeof req.body?.destination === 'string' ? req.body.destination : '';
    const destination = rawDestination.replace(/[\r\n\t]+/g, ' ').trim();

    if (!destination || destination.length < 3 || destination.length > 250) {
      res.status(400).json({
        error: 'Please enter a valid street address, city, or ZIP code.',
      });
      return;
    }

    const apiKey =
      process.env.GOOGLE_MAPS_API_KEY?.trim() ||
      process.env.VITE_GOOGLE_MAPS_API_KEY?.trim();

    if (!apiKey) {
      res.status(503).json({
        error:
          'Distance calculation service is not configured yet. Please select a distance bracket manually or call 407-864-0625.',
      });
      return;
    }

    const cacheKey = destination.toLowerCase().replace(/\s+/g, ' ');
    const cached = getCachedTrip(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    try {
      // Google Maps Platform Routes API v2 (https://developers.google.com/maps/documentation/routes/compute_route_directions?utm_campaign=gmp_mcp_codeassist_v1_aistudio)
      const routesResponse = await fetch(ROUTES_API_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'routes.distanceMeters,routes.duration',
          'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
        },
        body: JSON.stringify({
          origin: {
            address: PRIVATE_HOME_BASE_ADDRESS,
          },
          destination: {
            address: destination,
          },
          travelMode: 'DRIVE',
          routingPreference: 'TRAFFIC_UNAWARE',
          computeAlternativeRoutes: false,
          languageCode: 'en-US',
          regionCode: 'us',
          units: 'IMPERIAL',
        }),
      });

      if (!routesResponse.ok) {
        const status = routesResponse.status;
        let errorMessage = 'Unable to calculate driving distance for that address.';
        if (status === 400) {
          errorMessage =
            'We could not locate that address. Please include a street address, city, and state (e.g., FL) or ZIP code.';
        } else if (status === 403 || status === 429) {
          errorMessage =
            'Unable to load route data right now. Please select a distance bracket manually or call 407-864-0625.';
        }
        res.status(status >= 400 && status < 500 ? status : 502).json({
          error: errorMessage,
        });
        return;
      }

      const data = (await routesResponse.json()) as {
        routes?: Array<{
          distanceMeters?: number;
          duration?: string;
        }>;
      };

      const route = data.routes?.[0];
      if (!route || typeof route.distanceMeters !== 'number') {
        res.status(404).json({
          error:
            'No driving route found to that address. Please double-check the street, city, and Florida ZIP code.',
        });
        return;
      }

      const rawMiles = route.distanceMeters / 1609.344;
      const durationSeconds = parseDurationSeconds(route.duration);
      const calculation = calculateTravelFeeFromMiles(rawMiles, durationSeconds);

      const responsePayload = {
        destination,
        calculation,
      };

      setCachedTrip(cacheKey, responsePayload);
      res.json(responsePayload);
    } catch (err) {
      console.error('Error computing trip distance:', err);
      res.status(502).json({
        error:
          'Unable to reach the distance calculator right now. Please check your network or pick a distance tier manually.',
      });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NotarEez server running on http://localhost:${PORT}`);
  });
}

startServer();
