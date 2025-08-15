import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
};

export type Trip = {
  id: string;
  user_id: string;
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
  budget: number;
  status: 'planning' | 'booked' | 'completed';
  preferences: Record<string, any>;
  created_at: string;
  updated_at: string;
};

export type TripCollaborator = {
  id: string;
  trip_id: string;
  user_id: string;
  role: 'owner' | 'editor' | 'viewer';
  created_at: string;
};

export type Recommendation = {
  id: string;
  trip_id: string;
  type: 'hotel' | 'flight' | 'activity';
  title: string;
  description?: string;
  price: number;
  rating: number;
  image_url?: string;
  booking_url?: string;
  created_at: string;
};