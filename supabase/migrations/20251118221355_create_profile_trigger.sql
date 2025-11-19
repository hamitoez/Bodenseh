/*
  # Automatische Profile-Erstellung bei User-Registrierung
  
  ## Problem
  - Wenn User über Edge Function erstellt werden, wird das Profile manchmal nicht angelegt
  - Resultat: User existiert in auth.users aber nicht in profiles
  - User kann sich nicht einloggen und wird nicht angezeigt
  
  ## Lösung
  - Trigger der automatisch ein Profile erstellt wenn ein Auth-User erstellt wird
  - Nutzt user_metadata und app_metadata von auth.users
  
  ## Security
  - Trigger läuft mit SECURITY DEFINER (erhöhte Rechte)
  - Erstellt Profile nur wenn noch keines existiert (ON CONFLICT DO NOTHING)
*/

-- Function die beim Erstellen eines Auth-Users ein Profile anlegt
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, first_name, last_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', 'Unbekannt'),
    COALESCE(NEW.raw_user_meta_data->>'last_name', 'Unbekannt'),
    COALESCE(NEW.raw_app_meta_data->>'role', 'EMPLOYEE')
  )
  ON CONFLICT (id) DO NOTHING;
  
  RETURN NEW;
END;
$$;

-- Drop alter Trigger falls vorhanden
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Trigger erstellen der bei jedem INSERT auf auth.users läuft
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();