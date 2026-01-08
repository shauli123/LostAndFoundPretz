import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          phone_number: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          phone_number?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          phone_number?: string | null;
          updated_at?: string;
        };
      };
      found_items: {
        Row: {
          id: string;
          finder_id: string;
          category: string;
          public_description: string;
          private_simanim: string;
          general_location: string;
          found_date: string;
          status: 'active' | 'in_verification' | 'returned';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          finder_id: string;
          category: string;
          public_description: string;
          private_simanim: string;
          general_location: string;
          found_date: string;
          status?: 'active' | 'in_verification' | 'returned';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: 'active' | 'in_verification' | 'returned';
          updated_at?: string;
        };
      };
      lost_items: {
        Row: {
          id: string;
          loser_id: string;
          category: string;
          description: string;
          claimed_simanim: string | null;
          general_location: string;
          lost_date: string;
          status: 'active' | 'matched' | 'found';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          loser_id: string;
          category: string;
          description: string;
          claimed_simanim?: string | null;
          general_location: string;
          lost_date: string;
          status?: 'active' | 'matched' | 'found';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          claimed_simanim?: string;
          status?: 'active' | 'matched' | 'found';
          updated_at?: string;
        };
      };
      matches: {
        Row: {
          id: string;
          found_item_id: string;
          lost_item_id: string;
          status: 'pending' | 'verified' | 'rejected';
          created_at: string;
        };
        Insert: {
          id?: string;
          found_item_id: string;
          lost_item_id: string;
          status?: 'pending' | 'verified' | 'rejected';
          created_at?: string;
        };
        Update: {
          status?: 'pending' | 'verified' | 'rejected';
        };
      };
      messages: {
        Row: {
          id: string;
          match_id: string;
          sender_id: string;
          receiver_id: string;
          content: string;
          is_simanim_submission: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          match_id: string;
          sender_id: string;
          receiver_id: string;
          content: string;
          is_simanim_submission?: boolean;
          created_at?: string;
        };
        Update: Record<string, never>;
      };
    };
  };
}
