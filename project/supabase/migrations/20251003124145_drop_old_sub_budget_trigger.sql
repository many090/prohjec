/*
  # Drop old sub_budget trigger from transactions

  1. Changes
    - Drop the update_sub_budget_spent_trigger from transactions table
    - Drop the update_sub_budget_spent function if it exists
    
  2. Reason
    - Transactions now use account_id instead of sub_budget_id
    - The old trigger references sub_budget_id which no longer exists
    - This was causing errors when inserting transactions
*/

-- Drop the trigger
DROP TRIGGER IF EXISTS update_sub_budget_spent_trigger ON transactions;

-- Drop the function
DROP FUNCTION IF EXISTS update_sub_budget_spent();
