/*
# Alfa Job platform upgrade: accounts, images, reviews, messaging, jobs

1. New Tables
- `profiles`: public user profile, one per account
  - `id` (uuid, primary key, references auth.users, defaults to the signed-in user)
  - `display_name` (text, not null)
  - `phone` (text)
  - `city` (text)
  - `account_type` (text: 'provider' or 'seeker')
  - `created_at` (timestamp)
- `reviews`: ratings (1-5) left by signed-in users on a listing
  - `id`, `listing_id` (references listings), `user_id` (defaults to auth.uid()),
    `rating` (int 1-5), `comment` (text), `created_at`
- `conversations`: one per (listing, interested user); `sender_id` defaults to auth.uid()
- `messages`: chat messages inside a conversation; `sender_id` defaults to auth.uid()
- `jobs`: job ads of two kinds — 'hiring' (looking for an employee) and 'seeking' (looking for work)
  - `id`, `user_id` (defaults to auth.uid()), `job_type` ('hiring'|'seeking'), `title`,
    `profession` (text), `description`, `city`, `salary_note`, `contact_phone`, `created_at`

2. Modified Tables
- `listings`: add `user_id` (uuid, not null, default auth.uid()) so signed-in users own their ads;
  add `images` (text array, up to a few public storage URLs). Existing columns untouched.

3. Storage
- Create public bucket `listing-images` for ad photos.
- Authenticated users may upload only into their own folder (`auth.uid()`-prefixed path);
  everyone can read; owners can delete their own objects.

4. Security
- Enable RLS on all new tables with 4 policies per table where applicable.
- Browsing stays open: anon + authenticated can SELECT listings, categories, reviews, jobs.
- Writing requires sign-in: listings/jobs/reviews/conversations/messages/profiles writes
  are TO authenticated with ownership checks (`auth.uid()`).
- Reviews cannot be written by the listing's own owner (self-review blocked in WITH CHECK).
- Messages/conversations readable only by their participants (sender or listing owner).
- Grants: SELECT on public-read tables to anon + authenticated; INSERT/UPDATE/DELETE
  to authenticated only, on the columns the app writes.
*/

-- ---------- profiles ----------
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  phone text,
  city text,
  account_type text NOT NULL DEFAULT 'seeker' CHECK (account_type IN ('provider','seeker')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON profiles TO authenticated;
GRANT INSERT, UPDATE ON profiles TO authenticated;
GRANT INSERT (id, display_name, phone, city, account_type) ON profiles TO authenticated;
GRANT UPDATE (display_name, phone, city, account_type) ON profiles TO authenticated;

DROP POLICY IF EXISTS "profiles readable by authenticated" ON profiles;
CREATE POLICY "profiles readable by authenticated" ON profiles
FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "users insert own profile" ON profiles;
CREATE POLICY "users insert own profile" ON profiles
FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "users update own profile" ON profiles;
CREATE POLICY "users update own profile" ON profiles
FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- ---------- listings: ownership + images ----------
ALTER TABLE listings ADD COLUMN IF NOT EXISTS user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS images text[] NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS listings_user_idx ON listings(user_id);

-- write access now requires sign-in and ownership
DROP POLICY IF EXISTS "listings_insertable" ON listings;
DROP POLICY IF EXISTS "listings_readable" ON listings;

CREATE POLICY "listings readable by everyone" ON listings
FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "users insert own listing" ON listings
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "users update own listing" ON listings
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "users delete own listing" ON listings
FOR DELETE TO authenticated USING (auth.uid() = user_id);

GRANT SELECT ON listings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON listings TO authenticated;
GRANT INSERT (category_id, name, phone, city, title, description, price_note, user_id, images) ON listings TO authenticated;
GRANT UPDATE (category_id, name, phone, city, title, description, price_note, images) ON listings TO authenticated;

-- ---------- reviews ----------
CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reviews_listing_idx ON reviews(listing_id);

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON reviews TO anon, authenticated;
GRANT INSERT ON reviews TO authenticated;

DROP POLICY IF EXISTS "reviews readable by everyone" ON reviews;
CREATE POLICY "reviews readable by everyone" ON reviews
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "users insert own review" ON reviews;
CREATE POLICY "users insert own review" ON reviews
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND NOT EXISTS (
    SELECT 1 FROM listings
    WHERE listings.id = reviews.listing_id
      AND listings.user_id = auth.uid()
  )
);

-- ---------- conversations & messages ----------
CREATE TABLE IF NOT EXISTS conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (listing_id, sender_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS messages_conversation_idx ON messages(conversation_id, created_at);

ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON conversations TO authenticated;
GRANT INSERT ON conversations TO authenticated;
GRANT SELECT ON messages TO authenticated;
GRANT INSERT ON messages TO authenticated;

DROP POLICY IF EXISTS "participants read conversation" ON conversations;
CREATE POLICY "participants read conversation" ON conversations
FOR SELECT TO authenticated
USING (
  auth.uid() = sender_id
  OR EXISTS (
    SELECT 1 FROM listings
    WHERE listings.id = conversations.listing_id
      AND listings.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "users start conversation" ON conversations;
CREATE POLICY "users start conversation" ON conversations
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = sender_id
  AND EXISTS (SELECT 1 FROM listings WHERE listings.id = listing_id)
);

DROP POLICY IF EXISTS "participants read messages" ON messages;
CREATE POLICY "participants read messages" ON messages
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversations c
    WHERE c.id = messages.conversation_id
      AND (
        c.sender_id = auth.uid()
        OR EXISTS (
          SELECT 1 FROM listings
          WHERE listings.id = c.listing_id
            AND listings.user_id = auth.uid()
        )
      )
  )
);

DROP POLICY IF EXISTS "participants send messages" ON messages;
CREATE POLICY "participants send messages" ON messages
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = sender_id
  AND EXISTS (
    SELECT 1 FROM conversations c
    WHERE c.id = messages.conversation_id
      AND (
        c.sender_id = auth.uid()
        OR EXISTS (
          SELECT 1 FROM listings
          WHERE listings.id = c.listing_id
            AND listings.user_id = auth.uid()
        )
      )
  )
);

-- ---------- jobs ----------
CREATE TABLE IF NOT EXISTS jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  job_type text NOT NULL CHECK (job_type IN ('hiring','seeking')),
  title text NOT NULL,
  profession text NOT NULL,
  description text NOT NULL,
  city text NOT NULL,
  salary_note text,
  contact_phone text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS jobs_type_idx ON jobs(job_type);
CREATE INDEX IF NOT EXISTS jobs_city_idx ON jobs(city);

ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON jobs TO anon, authenticated;
GRANT INSERT, DELETE ON jobs TO authenticated;

DROP POLICY IF EXISTS "jobs readable by everyone" ON jobs;
CREATE POLICY "jobs readable by everyone" ON jobs
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "users insert own job" ON jobs;
CREATE POLICY "users insert own job" ON jobs
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "users delete own job" ON jobs;
CREATE POLICY "users delete own job" ON jobs
FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ---------- storage bucket for ad images ----------
INSERT INTO storage.buckets (id, name, public)
VALUES ('listing-images', 'listing-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "listing images public read" ON storage.objects;
CREATE POLICY "listing images public read" ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id = 'listing-images');

DROP POLICY IF EXISTS "listing images owner upload" ON storage.objects;
CREATE POLICY "listing images owner upload" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'listing-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "listing images owner delete" ON storage.objects;
CREATE POLICY "listing images owner delete" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'listing-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
