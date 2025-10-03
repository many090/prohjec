/*
  # Add currency field to user profiles

  1. Changes
    - Add currency column to user_profiles table with default value 'INR'
    - Update existing profiles to use INR as default currency

  2. Security
    - No changes to RLS policies needed
*/

-- Add currency column to user_profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'currency'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN currency text DEFAULT 'INR';
  END IF;
END $$;