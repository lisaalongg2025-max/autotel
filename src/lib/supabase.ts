import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database types
export interface Database {
  public: {
    Tables: {
      scans: {
        Row: {
          id: string;
          target: string;
          target_type: 'email' | 'username' | 'phone' | 'ip' | 'image';
          status: 'pending' | 'running' | 'completed' | 'failed';
          progress: number;
          created_at: string;
          completed_at: string | null;
          user_id: string | null;
        };
        Insert: Omit<Database['public']['Tables']['scans']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['scans']['Insert']>;
      };
      scan_results: {
        Row: {
          id: string;
          scan_id: string;
          source: string;
          category: string;
          data: Record<string, unknown>;
          confidence: number | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['scan_results']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['scan_results']['Insert']>;
      };
      image_uploads: {
        Row: {
          id: string;
          scan_id: string | null;
          storage_path: string | null;
          original_filename: string | null;
          mime_type: string | null;
          size_bytes: number | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['image_uploads']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['image_uploads']['Insert']>;
      };
      api_usage: {
        Row: {
          id: string;
          service: string;
          endpoint: string;
          status_code: number | null;
          response_time_ms: number | null;
          created_at: string;
          user_id: string | null;
        };
        Insert: Omit<Database['public']['Tables']['api_usage']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['api_usage']['Insert']>;
      };
    };
  };
}
