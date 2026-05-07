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
    const { data: scan, error } = await supabase
      .from('scans')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !scan) {
      return res.status(404).json({ message: 'Scan not found' });
    }

    return res.status(200).json(scan);
  } catch (error) {
    console.error('Get scan status error:', error);
    return res.status(500).json({ message: 'Failed to get scan status' });
  }
}
