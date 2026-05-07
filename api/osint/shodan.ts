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

  const { ip } = req.body;

  if (!ip || typeof ip !== 'string') {
    return res.status(400).json({ message: 'IP address is required' });
  }

  // Validate IP format (basic validation)
  const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  if (!ipRegex.test(ip)) {
    return res.status(400).json({ message: 'Invalid IP address format' });
  }

  const apiKey = process.env.SHODAN_API_KEY;
  
  if (!apiKey) {
    return res.status(500).json({ message: 'Shodan API key not configured' });
  }

  const startTime = Date.now();

  try {
    const response = await fetch(
      `https://api.shodan.io/shodan/host/${encodeURIComponent(ip)}?key=${apiKey}`
    );
    
    const data = await response.json();

    // Log API usage
    await supabase.from('api_usage').insert({
      service: 'shodan',
      endpoint: '/shodan/host',
      status_code: response.status,
      response_time_ms: Date.now() - startTime,
    });

    if (!response.ok) {
      return res.status(response.status).json({ 
        message: data.error || 'Shodan API error' 
      });
    }

    // Transform response to our format
    const result = {
      ip_str: data.ip_str,
      country_code: data.country_code,
      country_name: data.country_name,
      city: data.city,
      region_code: data.region_code,
      isp: data.isp,
      org: data.org,
      asn: data.asn,
      hostnames: data.hostnames || [],
      domains: data.domains || [],
      ports: data.ports || [],
      vulns: data.vulns ? Object.keys(data.vulns) : [],
      data: (data.data || []).map((service: any) => ({
        port: service.port,
        protocol: service.transport || 'tcp',
        product: service.product,
        version: service.version,
        banner: service.data?.substring(0, 500), // Truncate long banners
      })),
      last_update: data.last_update,
    };

    return res.status(200).json(result);
  } catch (error) {
    console.error('Shodan error:', error);
    return res.status(500).json({ message: 'Failed to query Shodan' });
  }
}
