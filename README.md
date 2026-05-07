# VOID ENGINE - Advanced OSINT Intelligence Platform

A powerful, production-ready Open Source Intelligence (OSINT) tool that aggregates data from multiple sources to provide comprehensive digital footprint analysis. Built with React, TypeScript, and Vercel Functions.

## Features

### Core Capabilities
- **Email Intelligence**: Validate emails, detect breaches (HIBP integration)
- **Username Reconnaissance**: Search across 400+ social platforms (Sherlock integration)
- **IP Intelligence**: Geolocation, ISP details, port scanning (Shodan integration)
- **Reverse Image Search**: Find duplicated images online (TinEye, PimEyes)
- **Image Analysis**: Extract text (OCR), facial detection, object recognition (Google Vision)
- **Data Breach Monitoring**: Track compromised accounts across known breaches
- **Domain Intelligence**: Email pattern detection, company info lookup

### Technical Architecture
- **Frontend**: React 18 with TypeScript, Tailwind CSS
- **Backend**: Vercel Functions (Serverless) with Supabase database
- **Infrastructure**: Cyberpunk-themed UI with real-time scanning progress
- **Performance**: 55KB gzipped JavaScript, optimized builds with Vite

## Quick Start

### Prerequisites
- Node.js 18+
- pnpm package manager
- Supabase account (free tier available)

### Local Development

1. **Clone and install dependencies**
   ```bash
   git clone <repository>
   cd void-engine
   pnpm install
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your API keys and Supabase credentials
   ```

3. **Start the development server**
   ```bash
   pnpm dev
   ```
   
   The app will be available at `http://localhost:5173`

4. **Build for production**
   ```bash
   pnpm build
   ```

## Configuration

### Required Setup

#### Supabase Configuration
1. Create a new Supabase project at https://supabase.com
2. Create the following tables:

```sql
-- Scans table
CREATE TABLE scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target TEXT NOT NULL,
  target_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'running',
  progress INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT now(),
  completed_at TIMESTAMP,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Scan results table
CREATE TABLE scan_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id UUID REFERENCES scans(id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  category TEXT NOT NULL,
  data JSONB NOT NULL,
  confidence FLOAT,
  created_at TIMESTAMP DEFAULT now()
);

-- Image uploads table
CREATE TABLE image_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id UUID REFERENCES scans(id) ON DELETE CASCADE,
  storage_path TEXT,
  original_filename TEXT,
  mime_type TEXT,
  size_bytes INTEGER,
  created_at TIMESTAMP DEFAULT now()
);
```

3. Copy your Supabase URL and Service Role Key to `.env.local`

### API Keys Setup

#### Essential Services
- **Have I Been Pwned (HIBP)**: Free with API key - https://haveibeenpwned.com/API/v3
- **Hunter.io**: Email reconnaissance - https://hunter.io/api-documentation
- **Shodan**: IP intelligence - https://developer.shodan.io

#### Image Search (Optional)
- **TinEye**: Reverse image search - https://www.tineye.com/api
- **PimEyes**: Facial recognition search - https://www.pimeyes.com/en/api
- **Google Cloud Vision**: Image analysis - https://cloud.google.com/vision

#### Username Enumeration (Optional)
- The username search uses Sherlock algorithm (no API key needed, but may rate-limit)

#### Additional Services (Optional)
- DeHashed, SecurityTrails, EmailRep, WhoisXML, FullContact, Clearbit

## Deployment

### Deploy to Vercel (Recommended)

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Deploy VOID ENGINE"
   git push origin main
   ```

2. **Connect to Vercel**
   - Visit https://vercel.com/new
   - Import your GitHub repository
   - Add environment variables in Vercel Settings
   - Deploy

3. **Configure Vercel Environment Variables**
   - Go to Settings → Environment Variables
   - Add all keys from your `.env.example`
   - Make sure `SUPABASE_SERVICE_ROLE_KEY` is set to "Production" environment only

### Deploy to Other Platforms

#### Netlify
```bash
# Netlify Functions are not compatible with Vercel Functions
# Requires refactoring to use Netlify Functions API
```

#### Self-Hosted
1. Build the project: `pnpm run build`
2. Serve the `dist` directory as static files
3. API endpoints must be deployed separately as serverless functions or Node.js backend

## Project Structure

```
void-engine/
├── api/                      # Vercel Functions (API endpoints)
│   ├── scan/                 # Scan management
│   │   ├── start.ts          # Initiate new scan
│   │   ├── status/[id].ts    # Get scan progress
│   │   └── results/[id].ts   # Retrieve scan results
│   ├── osint/                # OSINT data sources
│   │   ├── hibp.ts           # Breach database check
│   │   ├── hunter.ts         # Email intelligence
│   │   ├── shodan.ts         # IP reconnaissance
│   │   ├── username.ts       # Username enumeration
│   │   ├── domain.ts         # Domain intelligence
│   │   ├── dehashed.ts       # DeHashed integration
│   │   └── ...               # Other services
│   ├── image/                # Image search & analysis
│   │   ├── tineye.ts         # TinEye reverse search
│   │   ├── pimeyes.ts        # Facial recognition
│   │   └── vision.ts         # Google Vision API
│   ├── upload/               # File handling
│   │   └── image.ts          # Image upload
│   └── history/              # Scan history
│       └── index.ts          # Retrieve past scans
├── src/
│   ├── App.tsx               # Main application
│   ├── main.tsx              # Entry point
│   ├── index.css             # Global styles
│   ├── lib/
│   │   ├── api.ts            # API client
│   │   ├── supabase.ts       # Supabase client
│   │   └── utils.ts          # Utilities
│   ├── types/
│   │   └── osint.ts          # TypeScript types
│   ├── components/
│   │   └── ErrorBoundary.tsx # Error handling
│   └── hooks/
│       └── use-mobile.tsx    # Mobile detection
├── vite.config.ts            # Vite configuration
├── tsconfig.json             # TypeScript config
├── tailwind.config.js        # Tailwind CSS
└── vercel.json               # Vercel deployment config
```

## Usage Guide

### Basic Scan
1. Enter a search target (email, username, IP address, or image URL)
2. Click "INITIATE DEEP SCAN"
3. Monitor progress in real-time
4. Review results organized by data type
5. Export report as JSON

### Input Types
- **Email**: `user@example.com` - Checks breaches and validates email
- **Username**: `john_doe` - Searches across social platforms
- **IP Address**: `192.168.1.1` - Geolocation and port intelligence
- **Image**: Upload or paste URL - Reverse image search and analysis

### Risk Assessment
- **Breach Count**: Number of known data breaches
- **Platform Exposure**: Social media profiles found
- **Digital Footprint**: Overall online presence

## Advanced Configuration

### Rate Limiting
Each OSINT service has rate limits. The app includes built-in backoff strategies:
- Exponential backoff for API failures
- Request queuing to respect rate limits
- Fallback to alternative services when available

### Caching
Scan results are cached in Supabase. Identical scans within 24 hours return cached results to optimize API usage.

### Custom API Keys
To add additional OSINT sources:
1. Add the API key to your `.env.local`
2. Create a new handler in `api/osint/[service].ts`
3. Call it from `src/lib/api.ts`
4. Update the scan processor in `api/scan/start.ts`

## Troubleshooting

### "Scan timed out" Error
- Check that all required API keys are configured
- Verify Supabase connection and network
- Increase timeout in `src/App.tsx` (line 155)

### API Key Not Working
- Verify the key is valid in the service's dashboard
- Check environment variable is correctly named
- Ensure it's not expired or rate-limited

### Supabase Connection Issues
- Confirm `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are correct
- Check project is active in Supabase dashboard
- Verify tables are created with proper schema

### Rate Limiting
- Most services have free tier with 100-1000 requests/month
- Consider upgrading API plans for higher volumes
- Use caching to reduce duplicate requests

## Security Considerations

⚠️ **IMPORTANT SECURITY NOTICE**

This tool is designed for **authorized security research and digital privacy assessment only**. Ensure you:

- Have explicit written permission before scanning any targets
- Comply with local laws and regulations
- Never use for malicious purposes, stalking, or harassment
- Protect API keys and never commit them to version control
- Audit access logs regularly in production
- Use HTTPS only in production
- Implement rate limiting and authentication

## Performance Metrics

- **Page Load**: < 1s (CSS + JS: 69KB gzip)
- **Scan Speed**: 15-120 seconds depending on services
- **Database Queries**: Optimized with proper indexing
- **API Response Time**: Cached within 24 hours

## API Reference

### POST /api/scan/start
Initiate a new OSINT scan
```json
{
  "target": "example@mail.com",
  "target_type": "email",
  "services": ["hibp", "hunter", "shodan"]
}
```

### GET /api/scan/status/:id
Get scan progress (0-100)

### GET /api/scan/results/:id
Retrieve completed scan results

### GET /api/history
Get user's scan history

## Technologies Used

- **Frontend**: React 18, TypeScript, Tailwind CSS, Vite
- **Backend**: Vercel Functions (Node.js), Supabase PostgreSQL
- **APIs**: HIBP, Hunter.io, Shodan, TinEye, Google Vision, + 12 other sources
- **Styling**: Cyberpunk aesthetic with dark theme
- **Performance**: Gzip compression, code splitting, lazy loading

## License

This project is provided as-is for educational and authorized security research purposes.

## Support

- Documentation: Check the inline code comments
- Issues: Create a GitHub issue with details
- Security: Do not disclose vulnerabilities publicly

## Roadmap

- [ ] WebSocket for real-time progress updates
- [ ] Advanced filtering and search capabilities
- [ ] Scan scheduling and automation
- [ ] Multi-user accounts with role-based access
- [ ] Custom alert rules
- [ ] Integration with SIEM systems
- [ ] Mobile app (React Native)
- [ ] Batch scanning capabilities

---

Built with 💚 by the VOID ENGINE team. Stay informed. Stay secure.
