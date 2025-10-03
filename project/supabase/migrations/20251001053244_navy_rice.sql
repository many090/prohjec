/*
  # Fix RLS infinite recursion for expense groups

  1. Security Changes
    - Drop existing recursive policies
    - Create non-recursive policies for expense_groups and group_members
    - Ensure policies can be evaluated independently without circular references

  2. Tables affected
    - expense_groups: Updated SELECT policy to avoid recursion
    - group_members: Updated SELECT policy to be independent
*/

-- Drop existing policies that cause recursion
DROP POLICY IF EXISTS "Users can read groups they're members of" ON expense_groups;
DROP POLICY IF EXISTS "Users can read group memberships" ON group_members;
DROP POLICY IF EXISTS "Creators can update their groups" ON expense_groups;
DROP POLICY IF EXISTS "Users can create expense groups" ON expense_groups;
DROP POLICY IF EXISTS "Users can join groups" ON group_members;

-- Create non-recursive policy for group_members first (no dependencies)
CREATE POLICY "Users can view their own memberships"
  ON group_members
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own memberships"
  ON group_members
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Create non-recursive policies for expense_groups
CREATE POLICY "Users can view groups they created"
  ON expense_groups
  FOR SELECT
  TO authenticated
  USING (auth.uid() = creator_id);

CREATE POLICY "Users can view groups they joined"
  ON expense_groups
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM group_members 
      WHERE group_members.group_id = expense_groups.id 
      AND group_members.user_id = auth.uid() 
      AND group_members.is_active = true
    )
  );

CREATE POLICY "Users can create expense groups"
  ON expense_groups
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Creators can update their groups"
  ON expense_groups
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = creator_id)
  WITH CHECK (auth.uid() = creator_id);