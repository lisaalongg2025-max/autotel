import type { Connect } from 'vite';

export function apiMockMiddleware(): Connect.NextFunction {
  return async (req, res, next) => {
    // Parse body
    const url = new URL(req.url || '/', `http://${req.headers.host}`);
    
    // Handle API requests
    if (url.pathname.startsWith('/api/')) {
      // Parse request body
      let body: any = null;
      if (req.method === 'POST' || req.method === 'PUT') {
        const chunks: Buffer[] = [];
        await new Promise((resolve) => {
          req.on('data', (chunk) => chunks.push(chunk));
          req.on('end', resolve);
        });
        try {
          body = JSON.parse(Buffer.concat(chunks).toString());
        } catch {
          body = null;
        }
      }

      // Mock image search endpoints
      if (url.pathname === '/api/image/tineye' && req.method === 'POST') {
        res.setHeader('Content-Type', 'application/json');
        // Check if API key is configured
        if (!process.env.TINEYE_API_KEY) {
          res.writeHead(500);
          res.end(JSON.stringify({ 
            message: 'TinEye API key not configured. Please add TINEYE_API_KEY to environment variables.',
            help: 'Set TINEYE_API_KEY in your .env file or environment'
          }));
          return;
        }
        res.writeHead(200);
        res.end(JSON.stringify({ 
          total_results: 0, 
          total_pages: 0, 
          matches: [],
          _info: 'Using mock API - set TINEYE_API_KEY to enable real searches'
        }));
        return;
      }

      if (url.pathname === '/api/image/vision' && req.method === 'POST') {
        res.setHeader('Content-Type', 'application/json');
        // Check if API key is configured
        if (!process.env.GOOGLE_CLOUD_VISION_API_KEY) {
          res.writeHead(500);
          res.end(JSON.stringify({ 
            message: 'Google Cloud Vision API key not configured. Please add GOOGLE_CLOUD_VISION_API_KEY to environment variables.',
            help: 'Set GOOGLE_CLOUD_VISION_API_KEY in your .env file or environment'
          }));
          return;
        }
        res.writeHead(200);
        res.end(JSON.stringify({
          labels: [],
          faces: [],
          text: [],
          webEntities: [],
          visuallySimilarImages: [],
          pagesWithMatchingImages: [],
          safeSearch: {},
          _info: 'Using mock API - set GOOGLE_CLOUD_VISION_API_KEY to enable real searches'
        }));
        return;
      }

      if (url.pathname === '/api/image/pimeyes' && req.method === 'POST') {
        res.setHeader('Content-Type', 'application/json');
        // Check if API key is configured
        if (!process.env.PIMEYES_API_KEY) {
          res.writeHead(500);
          res.end(JSON.stringify({ 
            message: 'PimEyes API key not configured. Please add PIMEYES_API_KEY to environment variables.',
            setup_url: 'https://pimeyes.com/en/api'
          }));
          return;
        }
        res.writeHead(200);
        res.end(JSON.stringify({
          matches: [],
          total_results: 0,
          search_id: null,
          _info: 'Using mock API - set PIMEYES_API_KEY to enable real searches'
        }));
        return;
      }

      // Mock other OSINT endpoints
      if (url.pathname === '/api/osint/hibp' && req.method === 'POST') {
        res.setHeader('Content-Type', 'application/json');
        res.writeHead(200);
        res.end(JSON.stringify({ breaches: [], pastes: 0 }));
        return;
      }

      if (url.pathname === '/api/osint/hunter' && req.method === 'POST') {
        res.setHeader('Content-Type', 'application/json');
        res.writeHead(200);
        res.end(JSON.stringify({ status: 'unknown', result: 'unknown', score: 0 }));
        return;
      }

      if (url.pathname === '/api/osint/shodan' && req.method === 'POST') {
        res.setHeader('Content-Type', 'application/json');
        res.writeHead(200);
        res.end(JSON.stringify({ ip_str: '', country_name: '', city: '' }));
        return;
      }

      if (url.pathname === '/api/osint/username' && req.method === 'POST') {
        res.setHeader('Content-Type', 'application/json');
        res.writeHead(200);
        res.end(JSON.stringify([]));
        return;
      }

      if (url.pathname === '/api/scan/start' && req.method === 'POST') {
        res.setHeader('Content-Type', 'application/json');
        res.writeHead(200);
        res.end(JSON.stringify({
          id: `scan-${Date.now()}`,
          status: 'running',
          progress: 0
        }));
        return;
      }

      if (url.pathname.match(/^\/api\/scan\/status\//) && req.method === 'GET') {
        res.setHeader('Content-Type', 'application/json');
        res.writeHead(200);
        res.end(JSON.stringify({
          id: url.pathname.split('/').pop(),
          status: 'completed',
          progress: 100
        }));
        return;
      }

      if (url.pathname.match(/^\/api\/scan\/results\//) && req.method === 'GET') {
        res.setHeader('Content-Type', 'application/json');
        res.writeHead(200);
        res.end(JSON.stringify({
          id: url.pathname.split('/').pop(),
          results: {}
        }));
        return;
      }

      if (url.pathname === '/api/upload/image' && req.method === 'POST') {
        res.setHeader('Content-Type', 'application/json');
        res.writeHead(200);
        res.end(JSON.stringify({
          url: 'http://localhost:5173/placeholder.jpg',
          path: 'osint-images/placeholder.jpg'
        }));
        return;
      }
    }

    // Continue with next middleware
    next();
  };
}
