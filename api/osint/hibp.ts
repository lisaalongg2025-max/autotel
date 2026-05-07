import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const { email } = req.body;

  if (!email || typeof email !== 'string') {
    return res.status(400).json({ message: 'Email is required' });
  }

  const apiKey = process.env.HIBP_API_KEY;
  
  if (!apiKey) {
    return res.status(500).json({ message: 'HIBP API key not configured' });
  }

  const startTime = Date.now();

  try {
    // Check for breaches
    const breachesResponse = await fetch(
      `https://haveibeenpwned.com/api/v3/breachedaccount/${encodeURIComponent(email)}?truncateResponse=false`,
      {
        headers: {
          'hibp-api-key': apiKey,
          'user-agent': 'VoidEngine-OSINT',
        },
      }
    );

    let breaches = [];
    if (breachesResponse.status === 200) {
      breaches = await breachesResponse.json();
    } else if (breachesResponse.status !== 404) {
      // 404 means no breaches found, which is okay
      console.error('HIBP API error:', breachesResponse.status);
    }

    // Check for pastes (requires separate API call)
    const pastesResponse = await fetch(
      `https://haveibeenpwned.com/api/v3/pasteaccount/${encodeURIComponent(email)}`,
      {
        headers: {
          'hibp-api-key': apiKey,
          'user-agent': 'VoidEngine-OSINT',
        },
      }
    );

    let pastes = 0;
    if (pastesResponse.status === 200) {
      const pastesData = await pastesResponse.json();
      pastes = pastesData.length;
    }

    // Log API usage
    await supabase.from('api_usage').insert({
      service: 'hibp',
      endpoint: '/breachedaccount',
      status_code: breachesResponse.status,
      response_time_ms: Date.now() - startTime,
    });

    return res.status(200).json({ breaches, pastes });
  } catch (error) {
    console.error('HIBP error:', error);
    return res.status(500).json({ message: 'Failed to query Have I Been Pwned' });
  }
}
