import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Note: PimEyes API requires a paid subscription and has specific terms of service
// regarding facial recognition searches. Ensure compliance with applicable laws.

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const { image_url, image_base64 } = req.body;

  if (!image_url && !image_base64) {
    return res.status(400).json({ message: 'Either image_url or image_base64 is required' });
  }

  const apiKey = process.env.PIMEYES_API_KEY;
  
  if (!apiKey) {
    return res.status(500).json({ 
      message: 'PimEyes API key not configured. PimEyes requires a paid subscription.',
      setup_url: 'https://pimeyes.com/en/api' 
    });
  }

  const startTime = Date.now();

  try {
    // PimEyes API endpoint (this is an approximation - actual API may differ)
    // You'll need to check their actual API documentation for the correct endpoint
    const requestBody: any = {};
    
    if (image_url) {
      requestBody.image_url = image_url;
    } else if (image_base64) {
      requestBody.image = image_base64;
    }

    const response = await fetch('https://api.pimeyes.com/v1/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestBody),
    });

    const data = await response.json();

    // Log API usage
    await supabase.from('api_usage').insert({
      service: 'pimeyes',
      endpoint: '/v1/search',
      status_code: response.status,
      response_time_ms: Date.now() - startTime,
    });

    if (!response.ok) {
      return res.status(response.status).json({ 
        message: data.error || data.message || 'PimEyes API error' 
      });
    }

    // Transform response to our format
    const result = {
      matches: (data.results || data.matches || []).map((match: any) => ({
        thumbnailUrl: match.thumbnail_url || match.thumbnailUrl,
        sourceUrl: match.source_url || match.sourceUrl || match.url,
        siteName: match.site_name || match.siteName || match.domain,
        confidence: match.confidence || match.score,
        crawlDate: match.crawl_date || match.crawlDate,
      })),
      total_results: data.total_results || data.total || (data.results?.length || 0),
      search_id: data.search_id || data.id,
    };

    return res.status(200).json(result);
  } catch (error) {
    console.error('PimEyes error:', error);
    return res.status(500).json({ message: 'Failed to query PimEyes' });
  }
}
