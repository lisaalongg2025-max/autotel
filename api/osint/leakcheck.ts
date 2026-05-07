import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// LeakCheck API for comprehensive breach checking
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const { email, username, phone } = req.body;
  const query = email || username || phone;

  if (!query) {
    return res.status(400).json({ message: 'Email, username, or phone is required' });
  }

  const apiKey = process.env.LEAKCHECK_API_KEY;
  
  if (!apiKey) {
    return res.status(500).json({ message: 'LeakCheck API key not configured' });
  }

  const startTime = Date.now();

  try {
    // Determine query type
    let type = 'auto';
    if (email) type = 'email';
    else if (username) type = 'username';
    else if (phone) type = 'phone';

    const response = await fetch(
      `https://leakcheck.io/api/public?check=${encodeURIComponent(query)}&type=${type}`,
      {
        headers: {
          'X-API-Key': apiKey,
        },
      }
    );

    if (!response.ok) {
      console.error('LeakCheck API error:', response.status);
      return res.status(response.status).json({ message: 'LeakCheck API error' });
    }

    const data = await response.json();

    // Log API usage
    await supabase.from('api_usage').insert({
      service: 'leakcheck',
      endpoint: '/public',
      status_code: response.status,
      response_time_ms: Date.now() - startTime,
    });

    return res.status(200).json({
      found: data.found || false,
      sources: data.sources || [],
      fields: data.fields || [],
    });
  } catch (error) {
    console.error('LeakCheck error:', error);
    return res.status(500).json({ message: 'Failed to query LeakCheck' });
  }
}
