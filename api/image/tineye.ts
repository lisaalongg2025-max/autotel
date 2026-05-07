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

  const { image_url, image_base64 } = req.body;

  if (!image_url && !image_base64) {
    return res.status(400).json({ message: 'Either image_url or image_base64 is required' });
  }

  const apiKey = process.env.TINEYE_API_KEY;
  
  if (!apiKey) {
    return res.status(500).json({ message: 'TinEye API key not configured' });
  }

  const startTime = Date.now();

  try {
    const formData = new FormData();
    
    if (image_url) {
      // Use URL-based search
      formData.append('url', image_url);
    } else if (image_base64) {
      // Convert base64 to blob and upload
      const binaryData = Buffer.from(image_base64, 'base64');
      const blob = new Blob([binaryData], { type: 'image/jpeg' });
      formData.append('image', blob, 'image.jpg');
    }

    const response = await fetch(
      `https://api.tineye.com/rest/search/?api_key=${apiKey}`,
      {
        method: 'POST',
        body: formData,
      }
    );

    const data = await response.json();

    // Log API usage
    await supabase.from('api_usage').insert({
      service: 'tineye',
      endpoint: '/rest/search',
      status_code: response.status,
      response_time_ms: Date.now() - startTime,
    });

    if (!response.ok || data.code !== 200) {
      return res.status(response.status || 500).json({ 
        message: data.error || 'TinEye API error' 
      });
    }

    // Transform response to our format
    const result = {
      total_results: data.results?.total_results || 0,
      total_pages: data.results?.total_pages || 0,
      matches: (data.results?.matches || []).map((match: any) => ({
        backlinks: match.backlinks || [],
        score: match.score,
        image_url: match.image_url,
        width: match.width,
        height: match.height,
        size: match.size,
        format: match.format,
        overlay: match.overlay,
        domain: match.domain,
      })),
    };

    return res.status(200).json(result);
  } catch (error) {
    console.error('TinEye error:', error);
    return res.status(500).json({ message: 'Failed to query TinEye' });
  }
}
