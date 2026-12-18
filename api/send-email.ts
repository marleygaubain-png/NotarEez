import { handleSendEmailRequest } from './lib/resendEmailEngine.js';

interface VercelLikeRequest {
  method?: string;
  body?: unknown;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

/**
 * Vercel Serverless Function (`POST /api/send-email`) for production hosting on notareez.org.
 * Strictly awaits the Resend dispatch before sending the HTTP response.
 */
export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(405).json({ ok: false, simulated: false, results: [], error: 'Method Not Allowed' });
    return;
  }

  let parsedBody: unknown = req.body;
  if (typeof parsedBody === 'string') {
    try {
      parsedBody = JSON.parse(parsedBody);
    } catch {
      res.status(400).json({ ok: false, simulated: false, results: [], error: 'Malformed JSON body.' });
      return;
    }
  }

  const { httpStatus, body } = await handleSendEmailRequest(parsedBody);
  res.status(httpStatus).json(body);
}
