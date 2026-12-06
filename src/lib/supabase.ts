import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Profile {
  id: string;
  display_name: string;
  phone: string | null;
  city: string | null;
  account_type: 'provider' | 'seeker';
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  sort_order: number;
}

export interface Listing {
  id: string;
  category_id: string | null;
  name: string;
  phone: string;
  city: string;
  title: string;
  description: string;
  price_note: string | null;
  price_min: number | null;
  price_max: number | null;
  images: string[];
  created_at: string;
}

export interface ListingWithOwner extends Listing {
  user_id: string;
  categories: { id: string; name: string; icon: string } | null;
}

export interface Review {
  id: string;
  listing_id: string;
  user_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  profiles: { display_name: string } | null;
}

export interface Job {
  id: string;
  user_id: string;
  job_type: 'hiring' | 'seeking';
  title: string;
  profession: string;
  description: string;
  city: string;
  salary_note: string | null;
  salary_min: number | null;
  salary_max: number | null;
  contact_phone: string;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  type: 'message' | 'review';
  title: string;
  body: string | null;
  link_conversation_id: string | null;
  link_listing_id: string | null;
  read: boolean;
  created_at: string;
}

export interface ProfileStats {
  user_id: string;
  avg_rating: number;
  review_count: number;
  listing_count: number;
}

export interface Conversation {
  id: string;
  listing_id: string;
  sender_id: string;
  created_at: string;
  listings: { id: string; title: string; user_id: string } | null;
  profiles: { display_name: string } | null;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  profiles: { display_name: string } | null;
}

export const SYRIAN_CITIES = [
  'دمشق',
  'حلب',
  'حمص',
  'حماة',
  'اللاذقية',
  'طرطوس',
  'دير الزور',
  'الرقة',
  'الحسكة',
  'إدلب',
  'درعا',
  'السويداء',
  'الباب',
  'منبج',
];
