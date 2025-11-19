/*
  # Fix RLS Policies für shifts und locations
  
  1. Änderungen
    - Entfernt rekursive Subqueries auf profiles
    - Verwendet auth.jwt() für Admin-Check
    - Verwendet direkte auth.uid() für Employee-Check
  
  2. Sicherheit
    - Admins haben vollen Zugriff basierend auf user_metadata
    - Mitarbeiter sehen nur ihre eigenen Schichten
*/

-- Locations Policies neu erstellen
DROP POLICY IF EXISTS "Authentifizierte können Standorte sehen" ON locations;
DROP POLICY IF EXISTS "Admins können Standorte erstellen" ON locations;
DROP POLICY IF EXISTS "Admins können Standorte aktualisieren" ON locations;
DROP POLICY IF EXISTS "Admins können Standorte löschen" ON locations;

CREATE POLICY "Authentifizierte können Standorte lesen"
  ON locations FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admin kann Standorte erstellen"
  ON locations FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt() -> 'user_metadata' ->> 'role') = 'ADMIN');

CREATE POLICY "Admin kann Standorte aktualisieren"
  ON locations FOR UPDATE
  TO authenticated
  USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'ADMIN')
  WITH CHECK ((auth.jwt() -> 'user_metadata' ->> 'role') = 'ADMIN');

CREATE POLICY "Admin kann Standorte löschen"
  ON locations FOR DELETE
  TO authenticated
  USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'ADMIN');

-- Shifts Policies neu erstellen
DROP POLICY IF EXISTS "Admins können alle Schichten sehen" ON shifts;
DROP POLICY IF EXISTS "Mitarbeiter können eigene Schichten sehen" ON shifts;
DROP POLICY IF EXISTS "Admins können Schichten erstellen" ON shifts;
DROP POLICY IF EXISTS "Admins können Schichten aktualisieren" ON shifts;
DROP POLICY IF EXISTS "Admins können Schichten löschen" ON shifts;

CREATE POLICY "Admin kann alle Schichten lesen"
  ON shifts FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'ADMIN');

CREATE POLICY "Mitarbeiter kann eigene Schichten lesen"
  ON shifts FOR SELECT
  TO authenticated
  USING (employee_id = auth.uid());

CREATE POLICY "Admin kann Schichten erstellen"
  ON shifts FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt() -> 'user_metadata' ->> 'role') = 'ADMIN');

CREATE POLICY "Admin kann Schichten aktualisieren"
  ON shifts FOR UPDATE
  TO authenticated
  USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'ADMIN')
  WITH CHECK ((auth.jwt() -> 'user_metadata' ->> 'role') = 'ADMIN');

CREATE POLICY "Admin kann Schichten löschen"
  ON shifts FOR DELETE
  TO authenticated
  USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'ADMIN');