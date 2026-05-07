import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// DeHashed API for breach data and password hashes
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const { email, username, phone } = req.body;
  const query = email || username || phone;

  if (!query) {
    return res.status(400).json({ message: 'Email, username, or phone is required' });
  }

  const apiKey = process.env.DEHASHED_API_KEY;
  const apiEmail = process.env.DEHASHED_EMAIL;
  
  if (!apiKey || !apiEmail) {
    return res.status(500).json({ message: 'DeHashed API credentials not configured' });
  }

  const startTime = Date.now();

  try {
    // Build query based on input type
    let searchQuery = '';
    if (email) searchQuery = `email:${email}`;
    else if (username) searchQuery = `username:${username}`;
    else if (phone) searchQuery = `phone:${phone}`;

    const response = await fetch(
      `https://api.dehashed.com/search?query=${encodeURIComponent(searchQuery)}`,
      {
        headers: {
          'Accept': 'application/json',
          'Authorization': `Basic ${Buffer.from(`${apiEmail}:${apiKey}`).toString('base64')}`,
        },
      }
    );

    if (!response.ok) {
      console.error('DeHashed API error:', response.status);
      return res.status(response.status).json({ message: 'DeHashed API error' });
    }

    const data = await response.json();

    // Log API usage
    await supabase.from('api_usage').insert({
      service: 'dehashed',
      endpoint: '/search',
      status_code: response.status,
      response_time_ms: Date.now() - startTime,
    });

    // Extract relevant breach information
    const breaches = data.entries?.map((entry: any) => ({
      database: entry.database_name || 'Unknown',
      email: entry.email,
      username: entry.username,
      password: entry.password,
      hashedPassword: entry.hashed_password,
      name: entry.name,
      phone: entry.phone,
      address: entry.address,
      ip: entry.ip_address,
      obtainedDate: entry.obtained_at,
    })) || [];

    return res.status(200).json({
      total: data.total || 0,
      balance: data.balance,
      breaches,
    });
  } catch (error) {
    console.error('DeHashed error:', error);
    return res.status(500).json({ message: 'Failed to query DeHashed' });
  }
}
