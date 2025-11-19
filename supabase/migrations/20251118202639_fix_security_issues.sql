/*
  # Fix Security Issues - RLS Performance & Security

  ## Changes Made
  
  1. **RLS Performance Optimization**
     - Wrap all `auth.uid()` and `auth.jwt()` calls with `(select ...)` 
     - This prevents re-evaluation for each row, improving query performance at scale
  
  2. **Security Fix - user_metadata**
     - Move role from `user_metadata` to `app_metadata`
     - `user_metadata` is editable by users and SHOULD NEVER be used for security
     - `app_metadata` is only editable by admins/system
  
  3. **Function Search Path Security**
     - Add explicit `SET search_path = ''` to all functions
     - Prevents search path manipulation attacks
  
  4. **Remove Unused Indexes**
     - Drop indexes that haven't been used
     - Reduces storage and maintenance overhead
*/

-- ================================================
-- 1. DROP ALL EXISTING POLICIES
-- ================================================

-- Profiles policies
DROP POLICY IF EXISTS "User kann eigenes Profil lesen" ON profiles;
DROP POLICY IF EXISTS "Admin kann alle Profile lesen" ON profiles;
DROP POLICY IF EXISTS "Admin kann Profile erstellen" ON profiles;
DROP POLICY IF EXISTS "Admin kann Profile aktualisieren" ON profiles;
DROP POLICY IF EXISTS "Admin kann Profile löschen" ON profiles;

-- Locations policies
DROP POLICY IF EXISTS "Alle authentifizierten User können Standorte lesen" ON locations;
DROP POLICY IF EXISTS "Admin kann Standorte erstellen" ON locations;
DROP POLICY IF EXISTS "Admin kann Standorte aktualisieren" ON locations;
DROP POLICY IF EXISTS "Admin kann Standorte löschen" ON locations;

-- Shifts policies
DROP POLICY IF EXISTS "Mitarbeiter kann eigene Schichten lesen" ON shifts;
DROP POLICY IF EXISTS "Admin kann alle Schichten lesen" ON shifts;
DROP POLICY IF EXISTS "Admin kann Schichten erstellen" ON shifts;
DROP POLICY IF EXISTS "Admin kann Schichten aktualisieren" ON shifts;
DROP POLICY IF EXISTS "Admin kann Schichten löschen" ON shifts;

-- Notifications policies
DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
DROP POLICY IF EXISTS "Users can update own notifications" ON notifications;
DROP POLICY IF EXISTS "Users can delete own notifications" ON notifications;
DROP POLICY IF EXISTS "Admins can create notifications for anyone" ON notifications;

-- Notification settings policies
DROP POLICY IF EXISTS "Users can view own settings" ON notification_settings;
DROP POLICY IF EXISTS "Users can insert own settings" ON notification_settings;
DROP POLICY IF EXISTS "Users can update own settings" ON notification_settings;

-- ================================================
-- 2. CREATE OPTIMIZED & SECURE POLICIES
-- ================================================

-- PROFILES TABLE
-- Note: Using app_metadata instead of user_metadata for security
CREATE POLICY "User kann eigenes Profil lesen"
  ON profiles FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = id);

CREATE POLICY "Admin kann alle Profile lesen"
  ON profiles FOR SELECT
  TO authenticated
  USING ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN');

CREATE POLICY "Admin kann Profile erstellen"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN');

CREATE POLICY "Admin kann Profile aktualisieren"
  ON profiles FOR UPDATE
  TO authenticated
  USING ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN')
  WITH CHECK ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN');

CREATE POLICY "Admin kann Profile löschen"
  ON profiles FOR DELETE
  TO authenticated
  USING ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN');

-- LOCATIONS TABLE
CREATE POLICY "Alle authentifizierten User können Standorte lesen"
  ON locations FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admin kann Standorte erstellen"
  ON locations FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN');

CREATE POLICY "Admin kann Standorte aktualisieren"
  ON locations FOR UPDATE
  TO authenticated
  USING ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN')
  WITH CHECK ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN');

CREATE POLICY "Admin kann Standorte löschen"
  ON locations FOR DELETE
  TO authenticated
  USING ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN');

-- SHIFTS TABLE
CREATE POLICY "Mitarbeiter kann eigene Schichten lesen"
  ON shifts FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = employee_id);

CREATE POLICY "Admin kann alle Schichten lesen"
  ON shifts FOR SELECT
  TO authenticated
  USING ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN');

CREATE POLICY "Admin kann Schichten erstellen"
  ON shifts FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN');

CREATE POLICY "Admin kann Schichten aktualisieren"
  ON shifts FOR UPDATE
  TO authenticated
  USING ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN')
  WITH CHECK ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN');

CREATE POLICY "Admin kann Schichten löschen"
  ON shifts FOR DELETE
  TO authenticated
  USING ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN');

-- NOTIFICATIONS TABLE
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own notifications"
  ON notifications FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Admins can create notifications for anyone"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN');

-- NOTIFICATION SETTINGS TABLE
CREATE POLICY "Users can view own settings"
  ON notification_settings FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert own settings"
  ON notification_settings FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own settings"
  ON notification_settings FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- ================================================
-- 3. FIX FUNCTION SEARCH PATHS
-- ================================================

-- Recreate update_updated_at_column with secure search path
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Recreate create_default_notification_settings with secure search path
CREATE OR REPLACE FUNCTION create_default_notification_settings()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.notification_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Recreate get_unread_notification_count with secure search path
CREATE OR REPLACE FUNCTION get_unread_notification_count(user_uuid UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  unread_count INTEGER;
BEGIN
  SELECT COUNT(*)::INTEGER INTO unread_count
  FROM public.notifications
  WHERE user_id = user_uuid AND read = false;
  
  RETURN COALESCE(unread_count, 0);
END;
$$;

-- Recreate mark_all_notifications_read with secure search path
CREATE OR REPLACE FUNCTION mark_all_notifications_read(user_uuid UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.notifications
  SET read = true, updated_at = NOW()
  WHERE user_id = user_uuid AND read = false;
END;
$$;

-- ================================================
-- 4. REMOVE UNUSED INDEXES
-- ================================================

-- These indexes haven't been used, so we can remove them
DROP INDEX IF EXISTS idx_notifications_user_id;
DROP INDEX IF EXISTS idx_notifications_created_at;
DROP INDEX IF EXISTS idx_notification_settings_user_id;

-- Recreate composite index that will actually be used
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread 
  ON notifications(user_id, read, created_at DESC);