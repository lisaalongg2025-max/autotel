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

  const { query, type = 'email' } = req.body;

  if (!query || typeof query !== 'string') {
    return res.status(400).json({ message: 'Query is required' });
  }

  const apiKey = process.env.HUNTER_API_KEY;
  
  if (!apiKey) {
    return res.status(500).json({ message: 'Hunter.io API key not configured' });
  }

  const startTime = Date.now();

  try {
    let endpoint: string;
    
    if (type === 'domain') {
      // Domain search - find all emails associated with a domain
      endpoint = `https://api.hunter.io/v2/domain-search?domain=${encodeURIComponent(query)}&api_key=${apiKey}`;
    } else {
      // Email verification
      endpoint = `https://api.hunter.io/v2/email-verifier?email=${encodeURIComponent(query)}&api_key=${apiKey}`;
    }

    const response = await fetch(endpoint);
    const data = await response.json();

    // Log API usage
    await supabase.from('api_usage').insert({
      service: 'hunter',
      endpoint: type === 'domain' ? '/domain-search' : '/email-verifier',
      status_code: response.status,
      response_time_ms: Date.now() - startTime,
    });

    if (!response.ok) {
      return res.status(response.status).json({ 
        message: data.errors?.[0]?.details || 'Hunter.io API error' 
      });
    }

    return res.status(200).json(data.data);
  } catch (error) {
    console.error('Hunter.io error:', error);
    return res.status(500).json({ message: 'Failed to query Hunter.io' });
  }
}
