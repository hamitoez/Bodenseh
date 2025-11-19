/*
  # Benachrichtigungssystem für Bodenseh

  1. Neue Tabellen
    - `notifications`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key zu profiles)
      - `type` (text, Art der Benachrichtigung)
      - `title` (text)
      - `message` (text)
      - `read` (boolean, default false)
      - `action_url` (text, optional)
      - `metadata` (jsonb, zusätzliche Daten)
      - `created_at` (timestamptz)
    
    - `notification_settings`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key zu profiles, unique)
      - `email_enabled` (boolean)
      - `email_shift_assigned` (boolean)
      - `email_shift_reminder` (boolean)
      - `email_shift_changed` (boolean)
      - `in_app_enabled` (boolean)
      - `updated_at` (timestamptz)
  
  2. Sicherheit
    - RLS aktiviert für alle Tabellen
    - User können nur eigene Benachrichtigungen sehen
    - User können nur eigene Einstellungen ändern
    - Admins können Benachrichtigungen für alle erstellen
*/

-- Notifications Tabelle
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  read boolean DEFAULT false,
  action_url text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(user_id, read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- Notification Settings Tabelle
CREATE TABLE IF NOT EXISTS notification_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  email_enabled boolean DEFAULT true,
  email_shift_assigned boolean DEFAULT true,
  email_shift_reminder boolean DEFAULT true,
  email_shift_changed boolean DEFAULT true,
  in_app_enabled boolean DEFAULT true,
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notification_settings_user_id ON notification_settings(user_id);

-- RLS aktivieren
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies für notifications
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own notifications"
  ON notifications FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can create notifications for anyone"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'ADMIN'
    )
  );

CREATE POLICY "System can create notifications"
  ON notifications FOR INSERT
  TO service_role
  WITH CHECK (true);

-- RLS Policies für notification_settings
CREATE POLICY "Users can view own settings"
  ON notification_settings FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own settings"
  ON notification_settings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own settings"
  ON notification_settings FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Funktion: Default Settings erstellen wenn neuer User
CREATE OR REPLACE FUNCTION create_default_notification_settings()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO notification_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger für automatische Settings-Erstellung
DROP TRIGGER IF EXISTS on_profile_created_settings ON profiles;
CREATE TRIGGER on_profile_created_settings
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION create_default_notification_settings();

-- Funktion: Ungelesene Benachrichtigungen zählen
CREATE OR REPLACE FUNCTION get_unread_notification_count(user_uuid uuid)
RETURNS integer AS $$
  SELECT COUNT(*)::integer
  FROM notifications
  WHERE user_id = user_uuid AND read = false;
$$ LANGUAGE sql SECURITY DEFINER;

-- Funktion: Alle Benachrichtigungen als gelesen markieren
CREATE OR REPLACE FUNCTION mark_all_notifications_read(user_uuid uuid)
RETURNS void AS $$
  UPDATE notifications
  SET read = true
  WHERE user_id = user_uuid AND read = false;
$$ LANGUAGE sql SECURITY DEFINER;
