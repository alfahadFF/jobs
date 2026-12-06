/*
# Make profiles publicly readable

1. Modified Tables
- `profiles`: the SELECT policy now includes `anon` so public profile pages
  (display name, city, contact phone, ratings, listings) load for visitors
  who are not signed in. Write policies remain authenticated-only and
  owner-scoped; nothing else changes.

2. Security
- Public read of profiles is intentional: this data is what public profile
  pages show. Inserts/updates still require sign-in and only touch the
  owner's own row (auth.uid() = id).
*/

DROP POLICY IF EXISTS "profiles readable by authenticated" ON profiles;
CREATE POLICY "profiles readable by everyone" ON profiles
FOR SELECT TO anon, authenticated USING (true);

GRANT SELECT ON profiles TO anon;
