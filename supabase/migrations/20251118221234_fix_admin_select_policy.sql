/*
  # Fix Admin SELECT Policy für Profiles
  
  ## Problem
  - SELECT policy für Admins checkt noch `auth.jwt() -> app_metadata -> role`
  - Aber User haben role in `profiles` table gespeichert
  - Resultat: Admins können keine anderen User sehen
  
  ## Lösung
  - DROP alte SELECT policy für Admins
  - CREATE neue SELECT policy die `profiles.role` checkt
  
  ## Security
  - Weiterhin restriktiv: nur ADMIN kann alle Profile sehen
  - Normale User können nur ihr eigenes Profil sehen
*/

-- Drop alte Policy
DROP POLICY IF EXISTS "Admin kann alle Profile lesen" ON profiles;

-- Create neue Policy die profiles.role checkt
CREATE POLICY "Admin kann alle Profile lesen"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = (select auth.uid())
      AND role = 'ADMIN'
    )
  );