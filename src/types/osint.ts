// OSINT Types

export type TargetType = 'email' | 'username' | 'phone' | 'ip' | 'image';
export type ScanStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface Scan {
  id: string;
  target: string;
  target_type: TargetType;
  status: ScanStatus;
  progress: number;
  created_at: string;
  completed_at: string | null;
  user_id: string | null;
}

export interface ScanResult {
  id: string;
  scan_id: string;
  source: string;
  category: string;
  data: Record<string, unknown>;
  confidence: number | null;
  created_at: string;
}

export interface ImageUpload {
  id: string;
  scan_id: string | null;
  storage_path: string | null;
  original_filename: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
}

// API Response Types
export interface HIBPBreach {
  Name: string;
  Title: string;
  Domain: string;
  BreachDate: string;
  AddedDate: string;
  ModifiedDate: string;
  PwnCount: number;
  Description: string;
  DataClasses: string[];
  IsVerified: boolean;
  IsFabricated: boolean;
  IsSensitive: boolean;
  IsRetired: boolean;
  IsSpamList: boolean;
  IsMalware: boolean;
  LogoPath: string;
}

export interface HunterEmailResult {
  email: string;
  first_name: string | null;
  last_name: string | null;
  position: string | null;
  department: string | null;
  linkedin: string | null;
  twitter: string | null;
  phone_number: string | null;
  confidence: number;
  sources: {
    domain: string;
    uri: string;
    extracted_on: string;
  }[];
}

export interface HunterDomainResult {
  domain: string;
  disposable: boolean;
  webmail: boolean;
  accept_all: boolean;
  pattern: string | null;
  organization: string | null;
  emails: HunterEmailResult[];
}

export interface ShodanHostResult {
  ip_str: string;
  country_code: string;
  country_name: string;
  city: string | null;
  region_code: string | null;
  isp: string;
  org: string;
  asn: string;
  hostnames: string[];
  domains: string[];
  ports: number[];
  vulns?: string[];
  data: {
    port: number;
    protocol: string;
    product?: string;
    version?: string;
    banner?: string;
  }[];
  last_update: string;
}

export interface UsernameSearchResult {
  platform: string;
  url: string;
  exists: boolean;
  username: string;
  error?: string;
}

// Reverse Image Search Types
export interface TinEyeMatch {
  backlinks: {
    url: string;
    backlink: string;
    crawl_date: string;
  }[];
  score: number;
  image_url: string;
  width: number;
  height: number;
  size: number;
  format: string;
  overlay: string;
  domain: string;
}

export interface TinEyeResult {
  total_results: number;
  total_pages: number;
  matches: TinEyeMatch[];
}

export interface GoogleVisionLabel {
  description: string;
  score: number;
  topicality: number;
}

export interface GoogleVisionFace {
  joy: string;
  sorrow: string;
  anger: string;
  surprise: string;
  headwear: string;
  confidence: number;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface GoogleVisionWebEntity {
  entityId: string;
  score: number;
  description: string;
}

export interface GoogleVisionWebImage {
  url: string;
  score?: number;
}

export interface GoogleVisionResult {
  labels: GoogleVisionLabel[];
  faces: GoogleVisionFace[];
  text: string[];
  webEntities: GoogleVisionWebEntity[];
  visuallySimilarImages: GoogleVisionWebImage[];
  pagesWithMatchingImages: { url: string; pageTitle: string }[];
  safeSearch: {
    adult: string;
    spoof: string;
    medical: string;
    violence: string;
    racy: string;
  };
}

export interface PimEyesMatch {
  thumbnailUrl: string;
  sourceUrl: string;
  siteName: string;
  confidence: number;
  crawlDate: string;
}

export interface PimEyesResult {
  matches: PimEyesMatch[];
  total_results: number;
  search_id: string;
}

// Combined Scan Result
export interface OSINTScanResults {
  scan: Scan;
  results: {
    hibp?: {
      breaches: HIBPBreach[];
      pastes: number;
    };
    hunter?: HunterDomainResult | HunterEmailResult;
    shodan?: ShodanHostResult;
    username?: UsernameSearchResult[];
    tineye?: TinEyeResult;
    vision?: GoogleVisionResult;
    pimeyes?: PimEyesResult;
  };
}

// API Request Types
export interface StartScanRequest {
  target: string;
  target_type: TargetType;
  services?: string[];
}

export interface ImageSearchRequest {
  image_url?: string;
  image_base64?: string;
  services?: ('tineye' | 'vision' | 'pimeyes')[];
}
