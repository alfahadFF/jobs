/*
# Price range filters, public profiles, notifications

1. New Tables
- `notifications`: in-app notifications for a user
  - `id` (uuid, primary key)
  - `user_id` (uuid, references auth.users, defaults to auth.uid()) — the recipient
  - `type` (text: 'message' | 'review')
  - `title` (text), `body` (text)
  - `link_conversation_id` (uuid, nullable) — deep link target for message notifications
  - `link_listing_id` (uuid, nullable) — deep link target for review notifications
  - `read` (boolean, default false)
  - `created_at` (timestamp)
- Views: `listing_stats` (listing_id, avg_rating, review_count) and
  `profile_stats` (user_id, avg_rating, review_count, listing_count) —
  aggregated review/listing stats used on public profile and detail pages.

2. Modified Tables
- `listings`: add `price_min` and `price_max` (numeric, nullable) — structured price range
  so the UI can filter by budget. `price_note` stays as free text.
- `jobs`: add `salary_min` and `salary_max` (numeric, nullable) — structured salary range.

3. Triggers (security definer, search_path pinned)
- `create_review_notification`: after a review insert, notify the listing's owner
  (skip when the reviewer IS the owner — already blocked by RLS).
- `create_message_notification`: after a message insert, notify the conversation partner
  (the other side: sender's counterpart = listing owner, or the sender if the inserter is the owner).

4. Security
- Enable RLS on `notifications` with owner-scoped SELECT/UPDATE; nobody else can read
  notifications. Inserts happen only via the SECURITY DEFINER triggers, so no INSERT grant.
- Views run with invoker rights (security_invoker = true) so RLS on the base tables applies.
- Grants: SELECT on stats views to anon + authenticated (public data);
  notifications SELECT/UPDATE to authenticated only.
- Triggers revoked from PUBLIC: they fire server-side only, not callable.
- Existing tables' policies and grants unchanged.
*/

-- ---------- structured price columns ----------
ALTER TABLE listings ADD COLUMN IF NOT EXISTS price_min numeric;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS price_max numeric;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS salary_min numeric;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS salary_max numeric;

GRANT INSERT (price_min, price_max) ON listings TO authenticated;
GRANT INSERT (salary_min, salary_max) ON jobs TO authenticated;

-- ---------- notifications ----------
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('message','review')),
  title text NOT NULL,
  body text,
  link_conversation_id uuid,
  link_listing_id uuid,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_user_idx ON notifications(user_id, created_at DESC);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

GRANT SELECT, UPDATE ON notifications TO authenticated;

DROP POLICY IF EXISTS "users read own notifications" ON notifications;
CREATE POLICY "users read own notifications" ON notifications
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "users mark own notifications read" ON notifications;
CREATE POLICY "users mark own notifications read" ON notifications
FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- ---------- stats views (invoker rights: RLS applies) ----------
CREATE OR REPLACE VIEW listing_stats
WITH (security_invoker = true) AS
SELECT
  l.id AS listing_id,
  COALESCE(AVG(r.rating), 0) AS avg_rating,
  COUNT(r.id) AS review_count
FROM listings l
LEFT JOIN reviews r ON r.listing_id = l.id
GROUP BY l.id;

CREATE OR REPLACE VIEW profile_stats
WITH (security_invoker = true) AS
SELECT
  p.id AS user_id,
  COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0) AS avg_rating,
  COUNT(r.id) AS review_count,
  (SELECT COUNT(*) FROM listings l WHERE l.user_id = p.id) AS listing_count
FROM profiles p
LEFT JOIN listings l ON l.user_id = p.id
LEFT JOIN reviews r ON r.listing_id = l.id
GROUP BY p.id;

GRANT SELECT ON listing_stats TO anon, authenticated;
GRANT SELECT ON profile_stats TO anon, authenticated;

-- ---------- triggers ----------
CREATE OR REPLACE FUNCTION create_review_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_user uuid;
BEGIN
  SELECT user_id INTO target_user FROM listings WHERE id = NEW.listing_id;
  IF target_user IS NOT NULL AND target_user <> NEW.user_id THEN
    INSERT INTO notifications (user_id, type, title, body, link_listing_id)
    VALUES (
      target_user,
      'review',
      'تقييم جديد على خدمتك',
      'قيّم أحد المستخدمين خدمتك بـ ' || NEW.rating || ' من 5 نجوم',
      NEW.listing_id
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION create_message_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  conv_record RECORD;
  target_user uuid;
BEGIN
  SELECT c.sender_id, l.user_id AS listing_owner
  INTO conv_record
  FROM conversations c
  JOIN listings l ON l.id = c.listing_id
  WHERE c.id = NEW.conversation_id;

  IF conv_record IS NULL THEN
    RETURN NEW;
  END IF;

  IF conv_record.sender_id = NEW.sender_id THEN
    target_user := conv_record.listing_owner;
  ELSE
    target_user := conv_record.sender_id;
  END IF;

  IF target_user IS NOT NULL AND target_user <> NEW.sender_id THEN
    INSERT INTO notifications (user_id, type, title, body, link_conversation_id)
    VALUES (
      target_user,
      'message',
      'رسالة جديدة',
      'لديك رسالة جديدة في إحدى محادثاتك',
      NEW.conversation_id
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS review_notification_trigger ON reviews;
CREATE TRIGGER review_notification_trigger
AFTER INSERT ON reviews
FOR EACH ROW EXECUTE FUNCTION create_review_notification();

DROP TRIGGER IF EXISTS message_notification_trigger ON messages;
CREATE TRIGGER message_notification_trigger
AFTER INSERT ON messages
FOR EACH ROW EXECUTE FUNCTION create_message_notification();

REVOKE EXECUTE ON FUNCTION create_review_notification() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION create_message_notification() FROM PUBLIC, anon;
