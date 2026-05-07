import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface VisionRequest {
  requests: {
    image: { content?: string; source?: { imageUri: string } };
    features: { type: string; maxResults?: number }[];
  }[];
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const { image_url, image_base64 } = req.body;

  if (!image_url && !image_base64) {
    return res.status(400).json({ message: 'Either image_url or image_base64 is required' });
  }

  const apiKey = process.env.GOOGLE_CLOUD_VISION_API_KEY;
  
  if (!apiKey) {
    return res.status(500).json({ message: 'Google Cloud Vision API key not configured' });
  }

  const startTime = Date.now();

  try {
    // Build the request
    const visionRequest: VisionRequest = {
      requests: [
        {
          image: image_url 
            ? { source: { imageUri: image_url } }
            : { content: image_base64 },
          features: [
            { type: 'LABEL_DETECTION', maxResults: 20 },
            { type: 'FACE_DETECTION', maxResults: 10 },
            { type: 'TEXT_DETECTION' },
            { type: 'WEB_DETECTION', maxResults: 20 },
            { type: 'SAFE_SEARCH_DETECTION' },
          ],
        },
      ],
    };

    const response = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(visionRequest),
      }
    );

    const data = await response.json();

    // Log API usage
    await supabase.from('api_usage').insert({
      service: 'google_vision',
      endpoint: '/v1/images:annotate',
      status_code: response.status,
      response_time_ms: Date.now() - startTime,
    });

    if (!response.ok) {
      return res.status(response.status).json({ 
        message: data.error?.message || 'Google Vision API error' 
      });
    }

    const annotations = data.responses?.[0] || {};

    // Transform response to our format
    const result = {
      labels: (annotations.labelAnnotations || []).map((label: any) => ({
        description: label.description,
        score: label.score,
        topicality: label.topicality,
      })),
      faces: (annotations.faceAnnotations || []).map((face: any) => ({
        joy: face.joyLikelihood,
        sorrow: face.sorrowLikelihood,
        anger: face.angerLikelihood,
        surprise: face.surpriseLikelihood,
        headwear: face.headwearLikelihood,
        confidence: face.detectionConfidence,
        boundingBox: face.boundingPoly?.vertices?.[0] ? {
          x: face.boundingPoly.vertices[0].x || 0,
          y: face.boundingPoly.vertices[0].y || 0,
          width: (face.boundingPoly.vertices[2]?.x || 0) - (face.boundingPoly.vertices[0]?.x || 0),
          height: (face.boundingPoly.vertices[2]?.y || 0) - (face.boundingPoly.vertices[0]?.y || 0),
        } : null,
      })),
      text: annotations.textAnnotations 
        ? [annotations.textAnnotations[0]?.description].filter(Boolean)
        : [],
      webEntities: (annotations.webDetection?.webEntities || []).map((entity: any) => ({
        entityId: entity.entityId,
        score: entity.score,
        description: entity.description,
      })),
      visuallySimilarImages: (annotations.webDetection?.visuallySimilarImages || []).map((img: any) => ({
        url: img.url,
        score: img.score,
      })),
      pagesWithMatchingImages: (annotations.webDetection?.pagesWithMatchingImages || []).map((page: any) => ({
        url: page.url,
        pageTitle: page.pageTitle,
      })),
      safeSearch: annotations.safeSearchAnnotation || {
        adult: 'UNKNOWN',
        spoof: 'UNKNOWN',
        medical: 'UNKNOWN',
        violence: 'UNKNOWN',
        racy: 'UNKNOWN',
      },
    };

    return res.status(200).json(result);
  } catch (error) {
    console.error('Google Vision error:', error);
    return res.status(500).json({ message: 'Failed to query Google Vision' });
  }
}
