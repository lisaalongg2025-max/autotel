# VOID ENGINE Deployment Guide

Complete instructions for deploying VOID ENGINE to production.

## Prerequisites

- GitHub account with repository access
- Vercel account (free tier available at vercel.com)
- Supabase account (free tier available at supabase.com)
- All required API keys configured

## Quick Start Deployment (Vercel)

### 1. Prepare Your Repository

```bash
# Make sure all changes are committed
git add .
git commit -m "Prepare for production deployment"
git push origin main
```

### 2. Connect to Vercel

1. Go to https://vercel.com/new
2. Select "Import Git Repository"
3. Select your GitHub repository
4. Click "Import"

### 3. Configure Environment Variables

In Vercel Dashboard → Project Settings → Environment Variables:

#### Required Variables (Production)
```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

#### Optional Variables (by service)
```
HIBP_API_KEY=your_key
HUNTER_API_KEY=your_key
SHODAN_API_KEY=your_key
TINEYE_API_KEY=your_key
PIMEYES_API_KEY=your_key
GOOGLE_CLOUD_VISION_API_KEY=your_key
DEHASHED_API_KEY=your_key
LEAKCHECK_API_KEY=your_key
```

### 4. Deploy

1. Click "Deploy" in Vercel
2. Wait for build to complete
3. Your site will be live at `your-project.vercel.app`

## Production Configuration

### Supabase Setup

#### Create Database Tables

1. Go to your Supabase project SQL editor
2. Run the following SQL:

```sql
-- Create scans table
CREATE TABLE scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target TEXT NOT NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('email', 'username', 'phone', 'ip', 'image')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  created_at TIMESTAMP DEFAULT now(),
  completed_at TIMESTAMP,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create scan_results table
CREATE TABLE scan_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id UUID NOT NULL REFERENCES scans(id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  category TEXT NOT NULL,
  data JSONB NOT NULL,
  confidence FLOAT CHECK (confidence >= 0 AND confidence <= 1),
  created_at TIMESTAMP DEFAULT now()
);

-- Create image_uploads table
CREATE TABLE image_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id UUID REFERENCES scans(id) ON DELETE CASCADE,
  storage_path TEXT,
  original_filename TEXT,
  mime_type TEXT,
  size_bytes INTEGER CHECK (size_bytes > 0),
  created_at TIMESTAMP DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX idx_scans_user_id ON scans(user_id);
CREATE INDEX idx_scans_created_at ON scans(created_at DESC);
CREATE INDEX idx_scan_results_scan_id ON scan_results(scan_id);
CREATE INDEX idx_scan_results_source ON scan_results(source);
CREATE INDEX idx_image_uploads_scan_id ON image_uploads(scan_id);
```

#### Enable Row Level Security (RLS)

```sql
-- Enable RLS
ALTER TABLE scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE scan_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE image_uploads ENABLE ROW LEVEL SECURITY;

-- Allow service role to access all data
CREATE POLICY "Allow service role" ON scans
  USING (auth.uid() = user_id OR auth.role() = 'service_role');

CREATE POLICY "Allow service role" ON scan_results
  USING (auth.role() = 'service_role');

CREATE POLICY "Allow service role" ON image_uploads
  USING (auth.role() = 'service_role');
```

### Custom Domain

1. In Vercel Dashboard → Project Settings → Domains
2. Click "Add Domain"
3. Enter your domain name (e.g., osint.example.com)
4. Add the DNS records shown in Vercel
5. Wait for DNS propagation (usually 24 hours)

### HTTPS & SSL

Vercel automatically provisions free SSL certificates from Let's Encrypt. No additional configuration needed.

## Environment-Specific Configurations

### Development
```bash
pnpm dev
```
- Local server at `http://localhost:5173`
- All API keys optional
- Console logs enabled

### Staging
- Deploy to Vercel preview environment
- Use staging API keys if available
- Full functionality testing

### Production
- Main Vercel deployment
- Production API keys required
- Error logging enabled
- Performance monitoring enabled

## Monitoring & Maintenance

### Health Checks

Vercel will ping `/api/health-check` every 6 hours. Response format:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00Z",
  "services": {
    "database": "connected",
    "api": "operational"
  }
}
```

### Logs

View application logs in:
- Vercel Dashboard → Project → Deployments → (Latest) → Logs
- Functions tab for serverless function logs

### Performance Monitoring

Monitor key metrics:
- **First Contentful Paint (FCP)**: Target < 1.5s
- **Largest Contentful Paint (LCP)**: Target < 2.5s
- **Cumulative Layout Shift (CLS)**: Target < 0.1
- **Time to Interactive (TTI)**: Target < 3.5s

## Scaling Considerations

### For High Traffic (>1000 requests/day)

1. **Upgrade Supabase plan** for increased connection limits
2. **Enable caching** in Vercel:
   - Static assets cached for 1 year
   - API responses cached for 1 hour
3. **Rate limiting** on API endpoints
4. **Database optimization**:
   - Add missing indexes
   - Archive old scans (>30 days)

### Database Cleanup

```sql
-- Archive completed scans older than 30 days
DELETE FROM scan_results WHERE scan_id IN (
  SELECT id FROM scans 
  WHERE completed_at < now() - interval '30 days'
);

DELETE FROM scans 
WHERE completed_at < now() - interval '30 days';

-- Vacuum and analyze
VACUUM ANALYZE;
```

## Security Checklist

- [ ] All API keys rotated and secure
- [ ] Supabase RLS policies configured
- [ ] HTTPS enforced
- [ ] Security headers configured in vercel.json
- [ ] API rate limiting enabled
- [ ] Error logs don't expose sensitive data
- [ ] Database backups enabled in Supabase
- [ ] Access logs monitored for suspicious activity

## Troubleshooting

### Build Fails

1. Check build logs in Vercel Dashboard
2. Ensure all environment variables are set
3. Verify Node.js version compatibility

### API Endpoints 404

1. Verify API routes exist in `api/` directory
2. Check `vercel.json` rewrites configuration
3. Restart deployment

### Supabase Connection Errors

1. Verify `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
2. Check Supabase project is active
3. Test connection from Supabase dashboard SQL editor

### Performance Issues

1. Check Function duration in Vercel logs
2. Optimize database queries with better indexes
3. Implement caching for frequently accessed data
4. Consider upgrading API service tier

## Rollback Procedure

If deployment has issues:

1. In Vercel Dashboard → Deployments
2. Find the last stable deployment
3. Click the three dots → "Promote to Production"
4. Or redeploy with previous git commit:
   ```bash
   git revert <commit-hash>
   git push origin main
   ```

## Backup & Recovery

### Database Backups

Supabase automatically backs up daily. To manually backup:

1. Go to Supabase Dashboard → Backups
2. Click "Back up now"
3. Download backup file securely

### Disaster Recovery Plan

1. **Data Loss**: Restore from Supabase backups
2. **Code Issues**: Rollback to previous deployment
3. **Service Degradation**: Scale up Supabase/Vercel resources
4. **Security Breach**: Rotate all API keys immediately

## Cost Optimization

### Vercel Costs (Typical)
- Bandwidth: ~$0.50-1/GB (first 100GB free)
- Functions: ~$0.50/1M invocations
- Total: Usually < $10/month

### Supabase Costs (Typical)
- Database: $25/month (with generous free tier)
- Storage: Pay-as-you-go for image uploads
- Total: Usually < $25/month

### Cost Reduction Tips
- Use free tiers when appropriate
- Enable caching to reduce API calls
- Archive old scan data
- Monitor API usage regularly

## Further Support

- Vercel Docs: https://vercel.com/docs
- Supabase Docs: https://supabase.com/docs
- GitHub Issues: Report bugs and request features
- Email Support: support@example.com (if available)

---

Last Updated: January 2024
