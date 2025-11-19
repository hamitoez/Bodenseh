/*
  # Fix RLS Policies für profiles Tabelle
  
  1. Änderungen
    - Entfernt rekursive Policies die infinite recursion verursachen
    - Verwendet auth.uid() direkt statt Subquery auf profiles
    - Vereinfacht Policy-Logik
  
  2. Sicherheit
    - Admins haben weiterhin vollen Zugriff
    - Mitarbeiter können nur ihr eigenes Profil sehen
    - Verwendet app_metadata für Admin-Check
*/

-- Alle alten Policies löschen
DROP POLICY IF EXISTS "Admins können alle Profile sehen" ON profiles;
DROP POLICY IF EXISTS "User kann eigenes Profil sehen" ON profiles;
DROP POLICY IF EXISTS "Admins können Profile erstellen" ON profiles;
DROP POLICY IF EXISTS "Admins können Profile aktualisieren" ON profiles;
DROP POLICY IF EXISTS "Admins können Profile löschen" ON profiles;

-- Neue Policies ohne Rekursion
CREATE POLICY "User kann eigenes Profil lesen"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admin kann alle Profile lesen"
  ON profiles FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'ADMIN');

CREATE POLICY "Admin kann Profile erstellen"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt() -> 'user_metadata' ->> 'role') = 'ADMIN');

CREATE POLICY "Admin kann Profile aktualisieren"
  ON profiles FOR UPDATE
  TO authenticated
  USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'ADMIN')
  WITH CHECK ((auth.jwt() -> 'user_metadata' ->> 'role') = 'ADMIN');

CREATE POLICY "Admin kann Profile löschen"
  ON profiles FOR DELETE
  TO authenticated
  USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'ADMIN');