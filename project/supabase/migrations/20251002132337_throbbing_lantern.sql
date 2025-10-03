/*
  # Update transactions to use accounts instead of sub_budgets

  1. Changes
    - Rename sub_budget_id column to account_id in transactions table
    - Update foreign key constraint to reference accounts table
    - Update savings_goals to use account_id instead of sub_budget_id
    - Update RLS policies accordingly

  2. Security
    - Maintain existing RLS policies with updated column names
*/

-- Update transactions table
DO $$
BEGIN
  -- Check if sub_budget_id column exists and account_id doesn't
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'transactions' AND column_name = 'sub_budget_id'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'transactions' AND column_name = 'account_id'
  ) THEN
    -- Drop existing foreign key constraint
    ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_sub_budget_id_fkey;
    
    -- Rename column
    ALTER TABLE transactions RENAME COLUMN sub_budget_id TO account_id;
    
    -- Add new foreign key constraint
    ALTER TABLE transactions ADD CONSTRAINT transactions_account_id_fkey 
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Update savings_goals table
DO $$
BEGIN
  -- Check if sub_budget_id column exists and account_id doesn't
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'savings_goals' AND column_name = 'sub_budget_id'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'savings_goals' AND column_name = 'account_id'
  ) THEN
    -- Drop existing foreign key constraint
    ALTER TABLE savings_goals DROP CONSTRAINT IF EXISTS savings_goals_sub_budget_id_fkey;
    
    -- Rename column
    ALTER TABLE savings_goals RENAME COLUMN sub_budget_id TO account_id;
    
    -- Add new foreign key constraint
    ALTER TABLE savings_goals ADD CONSTRAINT savings_goals_account_id_fkey 
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL;
  END IF;
END $$;