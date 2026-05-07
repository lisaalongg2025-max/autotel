import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const { id } = req.query;

  if (!id || typeof id !== 'string') {
    return res.status(400).json({ message: 'Scan ID is required' });
  }

  try {
    // Get scan
    const { data: scan, error: scanError } = await supabase
      .from('scans')
      .select('*')
      .eq('id', id)
      .single();

    if (scanError || !scan) {
      return res.status(404).json({ message: 'Scan not found' });
    }

    // Get results
    const { data: rawResults, error: resultsError } = await supabase
      .from('scan_results')
      .select('*')
      .eq('scan_id', id)
      .order('created_at', { ascending: true });

    if (resultsError) {
      console.error('Error fetching results:', resultsError);
    }

    // Organize results by source
    const results: Record<string, any> = {};
    
    for (const result of rawResults || []) {
      if (result.source === 'hibp') {
        results.hibp = result.data;
      } else if (result.source === 'hunter') {
        results.hunter = result.data;
      } else if (result.source === 'shodan') {
        results.shodan = result.data;
      } else if (result.source === 'username_search') {
        results.username = result.data;
      } else if (result.source === 'tineye') {
        results.tineye = result.data;
      } else if (result.source === 'google_vision') {
        results.vision = result.data;
      } else if (result.source === 'pimeyes') {
        results.pimeyes = result.data;
      }
    }

    return res.status(200).json({
      scan,
      results,
    });
  } catch (error) {
    console.error('Get scan results error:', error);
    return res.status(500).json({ message: 'Failed to get scan results' });
  }
}
