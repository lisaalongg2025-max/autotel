import type { 
  StartScanRequest, 
  OSINTScanResults, 
  Scan,
  HIBPBreach,
  HunterEmailResult,
  HunterDomainResult,
  ShodanHostResult,
  UsernameSearchResult,
  TinEyeResult,
  GoogleVisionResult,
  PimEyesResult
} from '@/types/osint';

const API_BASE = '/api';

// Helper for API calls with improved error handling
async function apiCall<T>(endpoint: string, options?: RequestInit): Promise<T> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      signal: controller.signal,
      ...options,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      let error: any;
      try {
        error = await response.json();
      } catch {
        error = { message: `HTTP ${response.status}: ${response.statusText}` };
      }

      const errorMessage = error.message || error.error || `Request failed with status ${response.status}`;
      throw new Error(errorMessage);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      throw new Error('Network error: Unable to reach the server. Please check your connection.');
    }
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timeout: The server took too long to respond. Please try again.');
    }
    throw error;
  }
}

// Scan Management
export async function startScan(request: StartScanRequest): Promise<Scan> {
  return apiCall<Scan>('/scan/start', {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

export async function getScanStatus(scanId: string): Promise<Scan> {
  return apiCall<Scan>(`/scan/status/${scanId}`);
}

export async function getScanResults(scanId: string): Promise<OSINTScanResults> {
  return apiCall<OSINTScanResults>(`/scan/results/${scanId}`);
}

export async function getScanHistory(): Promise<Scan[]> {
  return apiCall<Scan[]>('/history');
}

// Individual OSINT Services
export async function checkHIBP(email: string): Promise<{ breaches: HIBPBreach[]; pastes: number }> {
  return apiCall('/osint/hibp', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function searchHunter(query: string, type: 'email' | 'domain'): Promise<HunterEmailResult | HunterDomainResult> {
  return apiCall('/osint/hunter', {
    method: 'POST',
    body: JSON.stringify({ query, type }),
  });
}

export async function searchShodan(ip: string): Promise<ShodanHostResult> {
  return apiCall('/osint/shodan', {
    method: 'POST',
    body: JSON.stringify({ ip }),
  });
}

export async function searchUsername(username: string): Promise<UsernameSearchResult[]> {
  return apiCall('/osint/username', {
    method: 'POST',
    body: JSON.stringify({ username }),
  });
}

// Reverse Image Search
export async function searchTinEye(imageUrl?: string, imageBase64?: string): Promise<TinEyeResult> {
  return apiCall('/image/tineye', {
    method: 'POST',
    body: JSON.stringify({ image_url: imageUrl, image_base64: imageBase64 }),
  });
}

export async function analyzeWithVision(imageUrl?: string, imageBase64?: string): Promise<GoogleVisionResult> {
  return apiCall('/image/vision', {
    method: 'POST',
    body: JSON.stringify({ image_url: imageUrl, image_base64: imageBase64 }),
  });
}

export async function searchPimEyes(imageUrl?: string, imageBase64?: string): Promise<PimEyesResult> {
  return apiCall('/image/pimeyes', {
    method: 'POST',
    body: JSON.stringify({ image_url: imageUrl, image_base64: imageBase64 }),
  });
}

// Upload image and get URL
export async function uploadImage(file: File): Promise<{ url: string; path: string }> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE}/upload/image`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Upload failed' }));
    throw new Error(error.message || 'Upload failed');
  }

  return response.json();
}

// Run comprehensive OSINT scan
export async function runComprehensiveScan(
  target: string,
  targetType: 'email' | 'username' | 'phone' | 'ip' | 'image',
  onProgress?: (progress: number, message: string) => void
): Promise<OSINTScanResults> {
  // Start the scan
  const scan = await startScan({ target, target_type: targetType });
  
  // Poll for status
  return new Promise((resolve, reject) => {
    const pollInterval = setInterval(async () => {
      try {
        const status = await getScanStatus(scan.id);
        
        if (onProgress) {
          onProgress(status.progress, `Scanning... ${status.progress}%`);
        }
        
        if (status.status === 'completed') {
          clearInterval(pollInterval);
          const results = await getScanResults(scan.id);
          resolve(results);
        } else if (status.status === 'failed') {
          clearInterval(pollInterval);
          reject(new Error('Scan failed'));
        }
      } catch (error) {
        clearInterval(pollInterval);
        reject(error);
      }
    }, 1000);
  });
}
