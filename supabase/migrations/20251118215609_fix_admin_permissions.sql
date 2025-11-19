/*
  # Fix Admin Permissions for CRUD Operations
  
  1. **Problem**
     - RLS policies check `app_metadata` for role
     - But users have role stored in profiles table
     - Admins cannot create/update/delete locations, users, shifts
  
  2. **Solution**
     - Update RLS policies to check profiles.role instead of JWT
     - This allows authenticated admins to perform CRUD operations
  
  3. **Security**
     - Still restrictive - only authenticated users with ADMIN role
     - Proper USING and WITH CHECK clauses
*/

-- ================================================
-- DROP OLD POLICIES
-- ================================================

-- Profiles
DROP POLICY IF EXISTS "Admin kann Profile erstellen" ON profiles;
DROP POLICY IF EXISTS "Admin kann Profile aktualisieren" ON profiles;
DROP POLICY IF EXISTS "Admin kann Profile löschen" ON profiles;

-- Locations
DROP POLICY IF EXISTS "Admin kann Standorte erstellen" ON locations;
DROP POLICY IF EXISTS "Admin kann Standorte aktualisieren" ON locations;
DROP POLICY IF EXISTS "Admin kann Standorte löschen" ON locations;

-- Shifts
DROP POLICY IF EXISTS "Admin kann Schichten erstellen" ON shifts;
DROP POLICY IF EXISTS "Admin kann Schichten aktualisieren" ON shifts;
DROP POLICY IF EXISTS "Admin kann Schichten löschen" ON shifts;

-- ================================================
-- CREATE NEW POLICIES - Check profiles.role
-- ================================================

-- PROFILES TABLE
CREATE POLICY "Admin kann Profile erstellen"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = (select auth.uid())
      AND role = 'ADMIN'
    )
  );

CREATE POLICY "Admin kann Profile aktualisieren"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = (select auth.uid())
      AND role = 'ADMIN'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = (select auth.uid())
      AND role = 'ADMIN'
    )
  );

CREATE POLICY "Admin kann Profile löschen"
  ON profiles FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = (select auth.uid())
      AND role = 'ADMIN'
    )
  );

-- LOCATIONS TABLE
CREATE POLICY "Admin kann Standorte erstellen"
  ON locations FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = (select auth.uid())
      AND role = 'ADMIN'
    )
  );

CREATE POLICY "Admin kann Standorte aktualisieren"
  ON locations FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = (select auth.uid())
      AND role = 'ADMIN'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = (select auth.uid())
      AND role = 'ADMIN'
    )
  );

CREATE POLICY "Admin kann Standorte löschen"
  ON locations FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = (select auth.uid())
      AND role = 'ADMIN'
    )
  );

-- SHIFTS TABLE
CREATE POLICY "Admin kann Schichten erstellen"
  ON shifts FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = (select auth.uid())
      AND role = 'ADMIN'
    )
  );

CREATE POLICY "Admin kann Schichten aktualisieren"
  ON shifts FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = (select auth.uid())
      AND role = 'ADMIN'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = (select auth.uid())
      AND role = 'ADMIN'
    )
  );

CREATE POLICY "Admin kann Schichten löschen"
  ON shifts FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = (select auth.uid())
      AND role = 'ADMIN'
    )
  );
