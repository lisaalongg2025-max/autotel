import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

type TargetType = 'email' | 'username' | 'phone' | 'ip' | 'image';

interface StartScanRequest {
  target: string;
  target_type: TargetType;
  services?: string[];
}

// Validate email format
function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Validate IP format
function isValidIP(ip: string): boolean {
  return /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/.test(ip);
}

// Validate username format
function isValidUsername(username: string): boolean {
  return /^[a-zA-Z0-9_.-]+$/.test(username);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const { target, target_type, services }: StartScanRequest = req.body;

  if (!target || !target_type) {
    return res.status(400).json({ message: 'target and target_type are required' });
  }

  // Validate target based on type
  if (target_type === 'email' && !isValidEmail(target)) {
    return res.status(400).json({ message: 'Invalid email format' });
  }
  if (target_type === 'ip' && !isValidIP(target)) {
    return res.status(400).json({ message: 'Invalid IP format' });
  }
  if (target_type === 'username' && !isValidUsername(target)) {
    return res.status(400).json({ message: 'Invalid username format' });
  }

  try {
    // Create scan record
    const { data: scan, error: scanError } = await supabase
      .from('scans')
      .insert({
        target,
        target_type,
        status: 'running',
        progress: 0,
      })
      .select()
      .single();

    if (scanError || !scan) {
      console.error('Error creating scan:', scanError);
      return res.status(500).json({ message: 'Failed to create scan' });
    }

    // Start background processing (non-blocking)
    processScan(scan.id, target, target_type, services).catch(console.error);

    return res.status(200).json(scan);
  } catch (error) {
    console.error('Start scan error:', error);
    return res.status(500).json({ message: 'Failed to start scan' });
  }
}

async function processScan(
  scanId: string,
  target: string,
  targetType: TargetType,
  services?: string[]
): Promise<void> {
  const results: any[] = [];
  let progress = 0;

  const updateProgress = async (newProgress: number) => {
    progress = newProgress;
    await supabase
      .from('scans')
      .update({ progress })
      .eq('id', scanId);
  };

  const saveResult = async (source: string, category: string, data: any, confidence?: number) => {
    const result = {
      scan_id: scanId,
      source,
      category,
      data,
      confidence,
    };
    results.push(result);
    await supabase.from('scan_results').insert(result);
  };

  try {
    const baseUrl = process.env.VERCEL_URL 
      ? `https://${process.env.VERCEL_URL}` 
      : 'http://localhost:3000';

    // Run appropriate services based on target type
    if (targetType === 'email') {
      // HIBP check
      await updateProgress(10);
      try {
        const hibpResponse = await fetch(`${baseUrl}/api/osint/hibp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: target }),
        });
        if (hibpResponse.ok) {
          const hibpData = await hibpResponse.json();
          await saveResult('hibp', 'breaches', hibpData, 0.95);
        }
      } catch (e) {
        console.error('HIBP error:', e);
      }

      // Hunter.io
      await updateProgress(30);
      try {
        const hunterResponse = await fetch(`${baseUrl}/api/osint/hunter`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: target, type: 'email' }),
        });
        if (hunterResponse.ok) {
          const hunterData = await hunterResponse.json();
          await saveResult('hunter', 'email_verification', hunterData, 0.85);
        }
      } catch (e) {
        console.error('Hunter error:', e);
      }

      // Extract username from email and search
      await updateProgress(50);
      const emailUsername = target.split('@')[0];
      try {
        const usernameResponse = await fetch(`${baseUrl}/api/osint/username`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: emailUsername }),
        });
        if (usernameResponse.ok) {
          const usernameData = await usernameResponse.json();
          await saveResult('username_search', 'social_profiles', usernameData, 0.7);
        }
      } catch (e) {
        console.error('Username search error:', e);
      }
    } else if (targetType === 'username') {
      // Username search
      await updateProgress(30);
      try {
        const usernameResponse = await fetch(`${baseUrl}/api/osint/username`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: target }),
        });
        if (usernameResponse.ok) {
          const usernameData = await usernameResponse.json();
          await saveResult('username_search', 'social_profiles', usernameData, 0.9);
        }
      } catch (e) {
        console.error('Username search error:', e);
      }
    } else if (targetType === 'ip') {
      // Shodan lookup
      await updateProgress(30);
      try {
        const shodanResponse = await fetch(`${baseUrl}/api/osint/shodan`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ip: target }),
        });
        if (shodanResponse.ok) {
          const shodanData = await shodanResponse.json();
          await saveResult('shodan', 'ip_intelligence', shodanData, 0.95);
        }
      } catch (e) {
        console.error('Shodan error:', e);
      }
    } else if (targetType === 'image') {
      // TinEye
      await updateProgress(20);
      try {
        const tineyeResponse = await fetch(`${baseUrl}/api/image/tineye`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image_url: target }),
        });
        if (tineyeResponse.ok) {
          const tineyeData = await tineyeResponse.json();
          await saveResult('tineye', 'reverse_image', tineyeData, 0.9);
        }
      } catch (e) {
        console.error('TinEye error:', e);
      }

      // Google Vision
      await updateProgress(50);
      try {
        const visionResponse = await fetch(`${baseUrl}/api/image/vision`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image_url: target }),
        });
        if (visionResponse.ok) {
          const visionData = await visionResponse.json();
          await saveResult('google_vision', 'image_analysis', visionData, 0.85);
        }
      } catch (e) {
        console.error('Google Vision error:', e);
      }

      // PimEyes
      await updateProgress(75);
      try {
        const pimeyesResponse = await fetch(`${baseUrl}/api/image/pimeyes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image_url: target }),
        });
        if (pimeyesResponse.ok) {
          const pimeyesData = await pimeyesResponse.json();
          await saveResult('pimeyes', 'facial_recognition', pimeyesData, 0.8);
        }
      } catch (e) {
        console.error('PimEyes error:', e);
      }
    }

    // Mark scan as completed
    await supabase
      .from('scans')
      .update({
        status: 'completed',
        progress: 100,
        completed_at: new Date().toISOString(),
      })
      .eq('id', scanId);
  } catch (error) {
    console.error('Scan processing error:', error);
    await supabase
      .from('scans')
      .update({
        status: 'failed',
        progress,
      })
      .eq('id', scanId);
  }
}
