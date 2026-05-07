import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Sherlock/Maigret-like username search across platforms
// This is a built-in implementation that doesn't require external APIs

interface PlatformConfig {
  name: string;
  urlTemplate: string;
  errorType: 'status_code' | 'message' | 'response_url';
  errorMessage?: string;
  errorUrl?: string;
}

const platforms: PlatformConfig[] = [
  { name: 'GitHub', urlTemplate: 'https://github.com/{username}', errorType: 'status_code' },
  { name: 'Twitter', urlTemplate: 'https://twitter.com/{username}', errorType: 'status_code' },
  { name: 'Instagram', urlTemplate: 'https://www.instagram.com/{username}/', errorType: 'status_code' },
  { name: 'Reddit', urlTemplate: 'https://www.reddit.com/user/{username}', errorType: 'status_code' },
  { name: 'LinkedIn', urlTemplate: 'https://www.linkedin.com/in/{username}', errorType: 'status_code' },
  { name: 'Pinterest', urlTemplate: 'https://www.pinterest.com/{username}/', errorType: 'status_code' },
  { name: 'Tumblr', urlTemplate: 'https://{username}.tumblr.com', errorType: 'status_code' },
  { name: 'Medium', urlTemplate: 'https://medium.com/@{username}', errorType: 'status_code' },
  { name: 'Twitch', urlTemplate: 'https://www.twitch.tv/{username}', errorType: 'status_code' },
  { name: 'Spotify', urlTemplate: 'https://open.spotify.com/user/{username}', errorType: 'status_code' },
  { name: 'SoundCloud', urlTemplate: 'https://soundcloud.com/{username}', errorType: 'status_code' },
  { name: 'DeviantArt', urlTemplate: 'https://www.deviantart.com/{username}', errorType: 'status_code' },
  { name: 'Flickr', urlTemplate: 'https://www.flickr.com/people/{username}/', errorType: 'status_code' },
  { name: 'Vimeo', urlTemplate: 'https://vimeo.com/{username}', errorType: 'status_code' },
  { name: 'GitLab', urlTemplate: 'https://gitlab.com/{username}', errorType: 'status_code' },
  { name: 'Bitbucket', urlTemplate: 'https://bitbucket.org/{username}/', errorType: 'status_code' },
  { name: 'HackerNews', urlTemplate: 'https://news.ycombinator.com/user?id={username}', errorType: 'status_code' },
  { name: 'ProductHunt', urlTemplate: 'https://www.producthunt.com/@{username}', errorType: 'status_code' },
  { name: 'Keybase', urlTemplate: 'https://keybase.io/{username}', errorType: 'status_code' },
  { name: 'Patreon', urlTemplate: 'https://www.patreon.com/{username}', errorType: 'status_code' },
  { name: 'TikTok', urlTemplate: 'https://www.tiktok.com/@{username}', errorType: 'status_code' },
  { name: 'Snapchat', urlTemplate: 'https://www.snapchat.com/add/{username}', errorType: 'status_code' },
  { name: 'Telegram', urlTemplate: 'https://t.me/{username}', errorType: 'status_code' },
  { name: 'Discord', urlTemplate: 'https://discord.com/users/{username}', errorType: 'status_code' },
  { name: 'Steam', urlTemplate: 'https://steamcommunity.com/id/{username}', errorType: 'status_code' },
  { name: 'Xbox', urlTemplate: 'https://xboxgamertag.com/search/{username}', errorType: 'status_code' },
  { name: 'PlayStation', urlTemplate: 'https://psnprofiles.com/{username}', errorType: 'status_code' },
  { name: 'Roblox', urlTemplate: 'https://www.roblox.com/users/profile?username={username}', errorType: 'status_code' },
  { name: 'Duolingo', urlTemplate: 'https://www.duolingo.com/profile/{username}', errorType: 'status_code' },
  { name: 'Goodreads', urlTemplate: 'https://www.goodreads.com/{username}', errorType: 'status_code' },
  { name: 'StackOverflow', urlTemplate: 'https://stackoverflow.com/users/{username}', errorType: 'status_code' },
  { name: 'Dribbble', urlTemplate: 'https://dribbble.com/{username}', errorType: 'status_code' },
  { name: 'Behance', urlTemplate: 'https://www.behance.net/{username}', errorType: 'status_code' },
  { name: 'About.me', urlTemplate: 'https://about.me/{username}', errorType: 'status_code' },
  { name: 'Gravatar', urlTemplate: 'https://en.gravatar.com/{username}', errorType: 'status_code' },
  { name: 'Quora', urlTemplate: 'https://www.quora.com/profile/{username}', errorType: 'status_code' },
  { name: 'Mastodon', urlTemplate: 'https://mastodon.social/@{username}', errorType: 'status_code' },
  { name: 'Threads', urlTemplate: 'https://www.threads.net/@{username}', errorType: 'status_code' },
  { name: 'Bluesky', urlTemplate: 'https://bsky.app/profile/{username}.bsky.social', errorType: 'status_code' },
  { name: 'Linktree', urlTemplate: 'https://linktr.ee/{username}', errorType: 'status_code' },
];

async function checkPlatform(
  platform: PlatformConfig,
  username: string,
  signal: AbortSignal
): Promise<{ platform: string; url: string; exists: boolean; username: string; error?: string }> {
  const url = platform.urlTemplate.replace('{username}', username);
  
  try {
    const response = await fetch(url, {
      method: 'HEAD',
      signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });
    
    // Most platforms return 404 for non-existent users
    const exists = response.status >= 200 && response.status < 400;
    
    return { platform: platform.name, url, exists, username };
  } catch (error: any) {
    if (error.name === 'AbortError') {
      return { platform: platform.name, url, exists: false, username, error: 'Timeout' };
    }
    return { platform: platform.name, url, exists: false, username, error: 'Request failed' };
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const { username } = req.body;

  if (!username || typeof username !== 'string') {
    return res.status(400).json({ message: 'Username is required' });
  }

  // Validate username format
  if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
    return res.status(400).json({ message: 'Invalid username format' });
  }

  const startTime = Date.now();

  try {
    // Check all platforms in parallel with timeout
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000); // 15s timeout

    const results = await Promise.all(
      platforms.map((platform) => checkPlatform(platform, username, controller.signal))
    );

    clearTimeout(timeout);

    // Log API usage
    await supabase.from('api_usage').insert({
      service: 'username_search',
      endpoint: '/osint/username',
      status_code: 200,
      response_time_ms: Date.now() - startTime,
    });

    // Sort results: found accounts first
    const sortedResults = results.sort((a, b) => {
      if (a.exists && !b.exists) return -1;
      if (!a.exists && b.exists) return 1;
      return a.platform.localeCompare(b.platform);
    });

    return res.status(200).json(sortedResults);
  } catch (error) {
    console.error('Username search error:', error);
    return res.status(500).json({ message: 'Failed to search usernames' });
  }
}
