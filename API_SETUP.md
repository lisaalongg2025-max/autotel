# Image Search API Setup Guide

## Problem Fixed
The 404 error for image search was occurring because the development environment didn't have proper API endpoint handling configured. The Vite dev server was not routing requests to `/api/*` endpoints.

## Solution Implemented
A Vite middleware has been added to handle API requests during development. The middleware:

1. **Intercepts API requests** at `/api/*` routes
2. **Provides mock responses** for testing without credentials
3. **Checks for required API keys** and provides helpful error messages
4. **Allows full functionality** when proper API keys are configured

## How It Works

### Development Mode (`pnpm dev`)
When you run the dev server, the Vite middleware automatically handles API requests:

- **Image Search Endpoints:**
  - `/api/image/tineye` - TinEye reverse image search
  - `/api/image/vision` - Google Cloud Vision API
  - `/api/image/pimeyes` - PimEyes facial recognition

- **OSINT Endpoints:**
  - `/api/osint/hibp` - Have I Been Pwned
  - `/api/osint/hunter` - Hunter.io email search
  - `/api/osint/shodan` - Shodan IP intelligence
  - `/api/osint/username` - Username search

- **Scan Management:**
  - `/api/scan/start` - Start a new scan
  - `/api/scan/status/{id}` - Check scan progress
  - `/api/scan/results/{id}` - Get scan results

### Production Mode (Vercel Deployment)
When deployed to Vercel, the actual Vercel serverless functions in the `api/` folder are used automatically. The middleware is development-only.

## API Key Configuration

To use the real APIs during development, set environment variables:

```bash
# Image Search APIs
export TINEYE_API_KEY="your_tineye_api_key"
export GOOGLE_CLOUD_VISION_API_KEY="your_google_cloud_key"
export PIMEYES_API_KEY="your_pimeyes_api_key"

# OSINT APIs
export HIBP_API_KEY="your_hibp_api_key"
export HUNTER_API_KEY="your_hunter_api_key"
export SHODAN_API_KEY="your_shodan_api_key"

# Database
export SUPABASE_URL="your_supabase_url"
export SUPABASE_SERVICE_ROLE_KEY="your_supabase_service_role_key"
```

Or create a `.env.local` file:

```
TINEYE_API_KEY=your_key_here
GOOGLE_CLOUD_VISION_API_KEY=your_key_here
PIMEYES_API_KEY=your_key_here
HIBP_API_KEY=your_key_here
HUNTER_API_KEY=your_key_here
SHODAN_API_KEY=your_key_here
SUPABASE_URL=your_url_here
SUPABASE_SERVICE_ROLE_KEY=your_key_here
```

## Testing API Endpoints

### Using curl:
```bash
# Test TinEye endpoint
curl -X POST http://localhost:5173/api/image/tineye \
  -H "Content-Type: application/json" \
  -d '{"image_url":"https://example.com/image.jpg"}'

# Test scan start
curl -X POST http://localhost:5173/api/scan/start \
  -H "Content-Type: application/json" \
  -d '{"target":"test@example.com","target_type":"email"}'
```

### Using the Frontend:
1. Open http://localhost:5173 in your browser
2. Enter a search target (email, username, IP, or image URL)
3. Click "SCAN" to start the analysis
4. The API middleware will handle all requests

## Files Modified

- **vite.config.ts** - Added API mock middleware plugin
- **vite-api-mock.ts** - Middleware implementation with mock responses
- **package.json** - Simplified dev script to use standard Vite

## Architecture

```
User Request
    ↓
Vite Dev Server (port 5173)
    ↓
API Middleware (vite-api-mock.ts)
    ├─ Checks for API keys
    ├─ Returns mock data if keys not set
    └─ Validates request format
    ↓
Frontend Application
```

## Troubleshooting

### Still Getting 404 Errors?
1. Make sure `pnpm dev` is running the Vite dev server
2. Check that API requests go to `http://localhost:5173/api/*`
3. Ensure the middleware is loaded (check for "API mock middleware" in server logs)

### API Returning Configuration Errors?
1. Check that required API keys are set in environment variables
2. For TinEye, Google Vision, and PimEyes - these are third-party APIs that require paid subscriptions
3. See section "API Key Configuration" above

### Database Errors?
Make sure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are properly configured in your environment or `.env.local` file.

## Next Steps

To fully enable all features:
1. Get API keys from each service provider
2. Add them to your environment variables
3. Deploy to Vercel with proper env vars configured
4. The real API endpoints will be used in production
