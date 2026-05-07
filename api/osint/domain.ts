import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Domain/Email OSINT using various sources
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const { email, domain } = req.body;
  const targetDomain = domain || (email ? email.split('@')[1] : null);

  if (!targetDomain) {
    return res.status(400).json({ message: 'Email or domain is required' });
  }

  const startTime = Date.now();

  try {
    const results: any = {
      mxRecords: [],
      subdomains: [],
      emails: [],
      technologies: [],
      socialLinks: [],
    };

    // Hunter.io Domain Search
    if (process.env.HUNTER_API_KEY) {
      try {
        const hunterResponse = await fetch(
          `https://api.hunter.io/v2/domain-search?domain=${encodeURIComponent(targetDomain)}&api_key=${process.env.HUNTER_API_KEY}`
        );
        if (hunterResponse.ok) {
          const hunterData = await hunterResponse.json();
          results.hunter = {
            organization: hunterData.data?.organization,
            emails: hunterData.data?.emails?.map((e: any) => ({
              email: e.value,
              type: e.type,
              confidence: e.confidence,
              firstName: e.first_name,
              lastName: e.last_name,
              position: e.position,
              department: e.department,
              linkedin: e.linkedin,
              twitter: e.twitter,
            })) || [],
            totalEmails: hunterData.meta?.results || 0,
            pattern: hunterData.data?.pattern,
          };
        }
      } catch (e) {
        console.error('Hunter domain search error:', e);
      }
    }

    // SecurityTrails API for subdomains
    if (process.env.SECURITYTRAILS_API_KEY) {
      try {
        const stResponse = await fetch(
          `https://api.securitytrails.com/v1/domain/${targetDomain}/subdomains`,
          {
            headers: {
              'APIKEY': process.env.SECURITYTRAILS_API_KEY,
            },
          }
        );
        if (stResponse.ok) {
          const stData = await stResponse.json();
          results.subdomains = stData.subdomains?.map((sub: string) => `${sub}.${targetDomain}`) || [];
        }
      } catch (e) {
        console.error('SecurityTrails error:', e);
      }
    }

    // BuiltWith API for technology stack
    if (process.env.BUILTWITH_API_KEY) {
      try {
        const bwResponse = await fetch(
          `https://api.builtwith.com/free1/api.json?KEY=${process.env.BUILTWITH_API_KEY}&LOOKUP=${targetDomain}`
        );
        if (bwResponse.ok) {
          const bwData = await bwResponse.json();
          results.technologies = bwData.groups?.flatMap((g: any) => 
            g.categories?.flatMap((c: any) => c.live || [])
          ) || [];
        }
      } catch (e) {
        console.error('BuiltWith error:', e);
      }
    }

    // DNS lookup using Google DoH
    try {
      const dnsTypes = ['A', 'AAAA', 'MX', 'TXT', 'NS'];
      const dnsResults: any = {};
      
      for (const type of dnsTypes) {
        const dnsResponse = await fetch(
          `https://dns.google/resolve?name=${targetDomain}&type=${type}`,
          { headers: { 'Accept': 'application/dns-json' } }
        );
        if (dnsResponse.ok) {
          const dnsData = await dnsResponse.json();
          dnsResults[type] = dnsData.Answer?.map((a: any) => a.data) || [];
        }
      }
      
      results.dns = dnsResults;
    } catch (e) {
      console.error('DNS lookup error:', e);
    }

    // Log API usage
    await supabase.from('api_usage').insert({
      service: 'domainosint',
      endpoint: '/osint/domain',
      status_code: 200,
      response_time_ms: Date.now() - startTime,
    });

    return res.status(200).json(results);
  } catch (error) {
    console.error('Domain OSINT error:', error);
    return res.status(500).json({ message: 'Failed to query domain data' });
  }
}
