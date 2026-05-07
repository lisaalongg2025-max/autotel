import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// People data lookup using various OSINT sources
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const { email, name, phone, address } = req.body;

  if (!email && !name && !phone && !address) {
    return res.status(400).json({ message: 'At least one identifier is required' });
  }

  const startTime = Date.now();

  try {
    const results: any = {
      profiles: [],
      addresses: [],
      phones: [],
      emails: [],
      associates: [],
      employment: [],
    };

    // WhoisXML People API
    if (process.env.WHOISXML_API_KEY && email) {
      try {
        const whoisResponse = await fetch(
          `https://www.whoisxmlapi.com/whoisserver/WhoisService?apiKey=${process.env.WHOISXML_API_KEY}&domainName=${email.split('@')[1]}&outputFormat=JSON`
        );
        if (whoisResponse.ok) {
          const whoisData = await whoisResponse.json();
          if (whoisData.WhoisRecord) {
            results.domainInfo = {
              registrant: whoisData.WhoisRecord.registrant,
              admin: whoisData.WhoisRecord.administrativeContact,
              technical: whoisData.WhoisRecord.technicalContact,
              createdDate: whoisData.WhoisRecord.createdDate,
              expiresDate: whoisData.WhoisRecord.expiresDate,
            };
          }
        }
      } catch (e) {
        console.error('WhoisXML error:', e);
      }
    }

    // EmailRep.io - Email reputation lookup
    if (process.env.EMAILREP_API_KEY && email) {
      try {
        const emailRepResponse = await fetch(
          `https://emailrep.io/${encodeURIComponent(email)}`,
          {
            headers: {
              'Key': process.env.EMAILREP_API_KEY,
              'User-Agent': 'VoidEngine-OSINT',
            },
          }
        );
        if (emailRepResponse.ok) {
          const emailRepData = await emailRepResponse.json();
          results.emailReputation = {
            reputation: emailRepData.reputation,
            suspicious: emailRepData.suspicious,
            references: emailRepData.references,
            details: emailRepData.details,
            profiles: emailRepData.details?.profiles || [],
          };
        }
      } catch (e) {
        console.error('EmailRep error:', e);
      }
    }

    // Fullcontact API for person enrichment
    if (process.env.FULLCONTACT_API_KEY && email) {
      try {
        const fullContactResponse = await fetch(
          'https://api.fullcontact.com/v3/person.enrich',
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${process.env.FULLCONTACT_API_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email }),
          }
        );
        if (fullContactResponse.ok) {
          const fcData = await fullContactResponse.json();
          results.personEnrichment = {
            fullName: fcData.fullName,
            ageRange: fcData.ageRange,
            gender: fcData.gender,
            location: fcData.location,
            title: fcData.title,
            organization: fcData.organization,
            bio: fcData.bio,
            socialProfiles: fcData.socialProfiles || [],
            photos: fcData.photos || [],
          };
        }
      } catch (e) {
        console.error('FullContact error:', e);
      }
    }

    // Clearbit API for company/person lookup
    if (process.env.CLEARBIT_API_KEY && email) {
      try {
        const clearbitResponse = await fetch(
          `https://person.clearbit.com/v2/combined/find?email=${encodeURIComponent(email)}`,
          {
            headers: {
              'Authorization': `Bearer ${process.env.CLEARBIT_API_KEY}`,
            },
          }
        );
        if (clearbitResponse.ok) {
          const clearbitData = await clearbitResponse.json();
          results.clearbit = {
            person: clearbitData.person,
            company: clearbitData.company,
          };
        }
      } catch (e) {
        console.error('Clearbit error:', e);
      }
    }

    // Log API usage
    await supabase.from('api_usage').insert({
      service: 'peopledata',
      endpoint: '/osint/peopledata',
      status_code: 200,
      response_time_ms: Date.now() - startTime,
    });

    return res.status(200).json(results);
  } catch (error) {
    console.error('People data error:', error);
    return res.status(500).json({ message: 'Failed to query people data' });
  }
}
