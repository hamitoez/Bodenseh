/*
  # Fix infinite recursion in RLS policies
  
  ## Problem
  - SELECT policy für Admins hat EXISTS(SELECT FROM profiles WHERE role = 'ADMIN')
  - Das erstellt infinite recursion: profiles policy liest profiles table!
  - Resultat: "infinite recursion detected in policy"
  
  ## Lösung
  - Nutze auth.jwt() -> app_metadata -> role für die Policy
  - app_metadata wird von Edge Function gesetzt beim User-Create
  - Kein Zirkelbezug mehr
  
  ## WICHTIG
  - Die Edge Function MUSS app_metadata.role setzen (macht sie bereits)
  - Trigger MUSS app_metadata.role ins Profile kopieren (macht er bereits)
*/

-- Drop problematic policy
DROP POLICY IF EXISTS "Admin kann alle Profile lesen" ON profiles;

-- Create new policy that uses app_metadata (no circular reference)
CREATE POLICY "Admin kann alle Profile lesen"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN'
  );