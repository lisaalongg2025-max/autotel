import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export const config = {
  api: {
    bodyParser: false, // Disable body parsing for file uploads
  },
};

// Simple multipart form data parser for file uploads
async function parseFormData(req: VercelRequest): Promise<{ file?: Buffer; filename?: string; mimetype?: string }> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    
    req.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });
    
    req.on('end', () => {
      const buffer = Buffer.concat(chunks);
      const contentType = req.headers['content-type'] || '';
      
      if (!contentType.includes('multipart/form-data')) {
        resolve({});
        return;
      }
      
      // Extract boundary
      const boundaryMatch = contentType.match(/boundary=(.+)/);
      if (!boundaryMatch) {
        resolve({});
        return;
      }
      
      const boundary = boundaryMatch[1];
      const parts = buffer.toString('binary').split(`--${boundary}`);
      
      for (const part of parts) {
        if (part.includes('filename=')) {
          const filenameMatch = part.match(/filename="([^"]+)"/);
          const contentTypeMatch = part.match(/Content-Type:\s*([^\r\n]+)/);
          
          // Find the start of file content (after double CRLF)
          const headerEnd = part.indexOf('\r\n\r\n');
          if (headerEnd === -1) continue;
          
          const fileContent = part.slice(headerEnd + 4, part.lastIndexOf('\r\n'));
          
          resolve({
            file: Buffer.from(fileContent, 'binary'),
            filename: filenameMatch?.[1],
            mimetype: contentTypeMatch?.[1]?.trim(),
          });
          return;
        }
      }
      
      resolve({});
    });
    
    req.on('error', reject);
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const { file, filename, mimetype } = await parseFormData(req);

    if (!file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (mimetype && !allowedTypes.includes(mimetype)) {
      return res.status(400).json({ message: 'Invalid file type. Allowed: JPEG, PNG, GIF, WebP' });
    }

    // Max file size: 10MB
    if (file.length > 10 * 1024 * 1024) {
      return res.status(400).json({ message: 'File too large. Maximum size: 10MB' });
    }

    // Generate unique filename
    const ext = filename?.split('.').pop() || 'jpg';
    const uniqueFilename = `${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;
    const storagePath = `osint-images/${uniqueFilename}`;

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from('uploads')
      .upload(storagePath, file, {
        contentType: mimetype || 'image/jpeg',
        upsert: false,
      });

    if (error) {
      console.error('Storage upload error:', error);
      return res.status(500).json({ message: 'Failed to upload image' });
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('uploads')
      .getPublicUrl(storagePath);

    return res.status(200).json({
      url: urlData.publicUrl,
      path: storagePath,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return res.status(500).json({ message: 'Failed to process upload' });
  }
}
