/*
# Create categories and service listings tables

1. New Tables
- `categories`: professional/service categories (e.g. plumbing, cleaning, electrical)
  - `id` (uuid, primary key)
  - `name` (text, not null) - Arabic category name
  - `icon` (text, not null) - lucide icon name for the category
  - `sort_order` (integer, default 0)
- `listings`: service provider ads posted by visitors
  - `id` (uuid, primary key)
  - `category_id` (uuid, references categories)
  - `name` (text, not null) - provider display name
  - `phone` (text, not null) - contact phone number
  - `city` (text, not null) - city of the provider
  - `title` (text, not null) - ad title
  - `description` (text, not null) - service description
  - `price_note` (text, nullable) - pricing info
  - `created_at` (timestamp)
2. Security
- Enable RLS on both tables.
- Grant SELECT/INSERT to anon + authenticated: this is a no-auth, shared/public app.
- Categories readable by everyone; listings readable by everyone, insertable by visitors.
- Only SELECT/INSERT granted: visitors cannot edit or delete ads.
*/

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  icon text NOT NULL DEFAULT 'Briefcase',
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  name text NOT NULL,
  phone text NOT NULL,
  city text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  price_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS listings_category_idx ON listings(category_id);
CREATE INDEX IF NOT EXISTS listings_city_idx ON listings(city);
CREATE INDEX IF NOT EXISTS listings_created_idx ON listings(created_at DESC);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON categories TO anon, authenticated;
GRANT SELECT, INSERT ON listings TO anon, authenticated;

DROP POLICY IF EXISTS "categories_readable" ON categories;
CREATE POLICY "categories_readable" ON categories
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "categories_insertable" ON categories;
CREATE POLICY "categories_insertable" ON categories
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "listings_readable" ON listings;
CREATE POLICY "listings_readable" ON listings
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "listings_insertable" ON listings;
CREATE POLICY "listings_insertable" ON listings
FOR INSERT TO anon, authenticated WITH CHECK (true);
