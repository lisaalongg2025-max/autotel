# VOID ENGINE - Quick Start Guide

Get up and running in 5 minutes.

## 1. Install & Setup (2 min)

```bash
# Install dependencies
pnpm install

# Copy environment template
cp .env.example .env.local

# Edit .env.local with your API keys
nano .env.local  # or use your editor
```

**Minimum required:**
```
SUPABASE_URL=your_url
SUPABASE_SERVICE_ROLE_KEY=your_key
```

## 2. Run Locally (1 min)

```bash
pnpm dev
```

Open browser: `http://localhost:5173`

## 3. Deploy to Production (2 min)

```bash
# Commit your changes
git add .
git commit -m "Deploy VOID ENGINE"
git push origin main

# Go to vercel.com/new and import your repository
# Add the same environment variables from .env.local
# Click Deploy
```

Your app will be live at: `your-project.vercel.app`

## Common Commands

```bash
# Development
pnpm dev              # Start dev server

# Building
pnpm build            # Build for production
pnpm preview          # Preview production build

# Code Quality
pnpm lint             # Check code style
pnpm build            # Type check with TypeScript

# Dependencies
pnpm install          # Install dependencies
pnpm outdated         # Check for updates
pnpm update           # Update dependencies
```

## Project Structure

```
api/              ← Serverless API endpoints
src/              ← React frontend code
  ├── App.tsx     ← Main application
  ├── lib/        ← Utilities and API client
  ├── types/      ← TypeScript definitions
  └── components/ ← React components
public/           ← Static assets
  └── favicon.svg ← App icon
```

## API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/scan/start` | POST | Start new scan |
| `/api/scan/status/:id` | GET | Get scan progress |
| `/api/scan/results/:id` | GET | Get scan results |
| `/api/history` | GET | Get past scans |

Example:
```bash
curl -X POST http://localhost:5173/api/scan/start \
  -H "Content-Type: application/json" \
  -d '{"target":"user@example.com","target_type":"email"}'
```

## Key Features at a Glance

- Email breach checking (HIBP)
- Username enumeration across 400+ platforms
- IP geolocation and port scanning
- Reverse image search
- Image analysis with OCR and face detection
- Real-time progress tracking
- JSON export of results

## Environment Variables

See `.env.example` for complete list. Most important:

| Variable | Required | Purpose |
|----------|----------|---------|
| `SUPABASE_URL` | Yes | Database URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Database auth |
| `HIBP_API_KEY` | Optional | Email breach data |
| `HUNTER_API_KEY` | Optional | Email intelligence |
| `SHODAN_API_KEY` | Optional | IP scanning |

## Troubleshooting

### "Module not found"
```bash
pnpm install
```

### "API endpoint 404"
- Check `vercel.json` configuration
- Ensure API files exist in `api/` directory
- Restart dev server

### "Cannot connect to Supabase"
- Verify `SUPABASE_URL` and key in `.env.local`
- Check Supabase project is active
- Test with Supabase SQL editor

### "Scan timeout"
- Increase timeout in `src/App.tsx` line 155
- Check API keys are valid
- Verify network connection

## Adding a New API Source

1. Create handler: `api/osint/[service].ts`
2. Add client method: `src/lib/api.ts`
3. Add type: `src/types/osint.ts`
4. Integrate in scanner: `api/scan/start.ts`
5. Display results: `src/App.tsx`

See CONTRIBUTING.md for detailed guide.

## Performance Tips

- Keep bundle size < 100KB (currently 57KB)
- Cache API responses (24 hours)
- Use lazy loading for components
- Optimize images before uploading
- Monitor API usage to avoid rate limits

## Security Checklist

- [ ] API keys stored in `.env.local` (never commit)
- [ ] Service role key protected (server-side only)
- [ ] HTTPS enabled in production
- [ ] RLS policies configured in Supabase
- [ ] Rate limiting enabled
- [ ] Error logs reviewed for sensitive data

## Useful Links

- Docs: `README.md`
- Deployment: `DEPLOYMENT.md`
- Contributing: `CONTRIBUTING.md`
- Vercel: https://vercel.com
- Supabase: https://supabase.com
- TypeScript: https://typescriptlang.org

## Need Help?

1. Read the full README.md
2. Check CONTRIBUTING.md for code guidelines
3. Review DEPLOYMENT.md for production setup
4. Check console logs for error messages
5. Ask in GitHub issues/discussions

---

**You're all set!** Start developing and deploying with confidence.
