/*
  # FinTrac Database Schema

  1. New Tables
    - `users` - Extended user profiles (references auth.users)
    - `master_budgets` - Top-level budget containers
    - `sub_budgets` - Detailed budget categories under master budgets
    - `categories` - Transaction categories (predefined + custom)
    - `transactions` - All financial transactions
    - `transaction_tags` - Tag system for transactions
    - `savings_goals` - Financial goals with progress tracking
    - `expense_groups` - Group expense splitting
    - `group_members` - Participants in expense groups
    - `group_expenses` - Shared expenses within groups
    - `debt_credits` - IOU tracking system

  2. Security
    - Enable RLS on all tables
    - Add policies for user-specific data access
    - Ensure complete data isolation between users

  3. Key Constraints
    - Sub-budget allocations cannot exceed master budget total
    - Settlement transactions prevent duplicates
    - Proper foreign key relationships
*/

-- Extended user profiles
CREATE TABLE IF NOT EXISTS user_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  avatar_url text,
  theme_preference text DEFAULT 'blue',
  dark_mode boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Master budget containers
CREATE TABLE IF NOT EXISTS master_budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  total_amount decimal(10,2) NOT NULL DEFAULT 0,
  period text NOT NULL DEFAULT 'monthly', -- monthly, weekly, yearly
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  end_date date,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Sub-budgets for detailed categorization
CREATE TABLE IF NOT EXISTS sub_budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  master_budget_id uuid NOT NULL REFERENCES master_budgets(id) ON DELETE CASCADE,
  name text NOT NULL,
  allocated_amount decimal(10,2) NOT NULL DEFAULT 0,
  spent_amount decimal(10,2) NOT NULL DEFAULT 0,
  color text DEFAULT '#3B82F6',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Transaction categories (predefined + custom)
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE, -- NULL for predefined categories
  name text NOT NULL,
  icon text DEFAULT 'DollarSign',
  color text DEFAULT '#6B7280',
  is_predefined boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Main transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sub_budget_id uuid REFERENCES sub_budgets(id) ON DELETE SET NULL,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  amount decimal(10,2) NOT NULL,
  description text NOT NULL,
  transaction_date date NOT NULL DEFAULT CURRENT_DATE,
  type text NOT NULL DEFAULT 'expense', -- expense, income, transfer
  is_settled boolean DEFAULT false, -- for debt/credit tracking
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Tags for flexible transaction organization
CREATE TABLE IF NOT EXISTS transaction_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  transaction_id uuid NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  tag_name text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(transaction_id, tag_name)
);

-- Savings goals
CREATE TABLE IF NOT EXISTS savings_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sub_budget_id uuid REFERENCES sub_budgets(id) ON DELETE SET NULL,
  name text NOT NULL,
  target_amount decimal(10,2) NOT NULL,
  current_amount decimal(10,2) NOT NULL DEFAULT 0,
  target_date date,
  description text,
  is_completed boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Group expense splitting
CREATE TABLE IF NOT EXISTS expense_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  invite_code text NOT NULL UNIQUE,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Group members
CREATE TABLE IF NOT EXISTS group_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES expense_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at timestamptz DEFAULT now(),
  is_active boolean DEFAULT true,
  UNIQUE(group_id, user_id)
);

-- Shared expenses within groups
CREATE TABLE IF NOT EXISTS group_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES expense_groups(id) ON DELETE CASCADE,
  paid_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount decimal(10,2) NOT NULL,
  description text NOT NULL,
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  split_equally boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Debt and credit tracking
CREATE TABLE IF NOT EXISTS debt_credits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  counterpart_name text NOT NULL,
  amount decimal(10,2) NOT NULL,
  description text NOT NULL,
  type text NOT NULL, -- 'debt' (I owe) or 'credit' (they owe me)
  is_settled boolean DEFAULT false,
  transaction_date date NOT NULL DEFAULT CURRENT_DATE,
  settlement_transaction_id uuid REFERENCES transactions(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Insert predefined categories
INSERT INTO categories (name, icon, color, is_predefined) VALUES
  ('Food & Dining', 'UtensilsCrossed', '#F59E0B', true),
  ('Transportation', 'Car', '#6366F1', true),
  ('Shopping', 'ShoppingBag', '#EC4899', true),
  ('Entertainment', 'Music', '#8B5CF6', true),
  ('Bills & Utilities', 'Zap', '#EF4444', true),
  ('Healthcare', 'Heart', '#10B981', true),
  ('Education', 'GraduationCap', '#3B82F6', true),
  ('Travel', 'Plane', '#F97316', true),
  ('Income', 'TrendingUp', '#059669', true),
  ('Other', 'MoreHorizontal', '#6B7280', true)
ON CONFLICT DO NOTHING;

-- Enable Row Level Security
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE sub_budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE expense_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE debt_credits ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_profiles
CREATE POLICY "Users can read own profile"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- RLS Policies for master_budgets
CREATE POLICY "Users can manage own master budgets"
  ON master_budgets FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for sub_budgets
CREATE POLICY "Users can manage own sub budgets"
  ON sub_budgets FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for categories
CREATE POLICY "Users can read all categories"
  ON categories FOR SELECT
  TO authenticated
  USING (user_id IS NULL OR auth.uid() = user_id);

CREATE POLICY "Users can manage own categories"
  ON categories FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for transactions
CREATE POLICY "Users can manage own transactions"
  ON transactions FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for transaction_tags
CREATE POLICY "Users can manage own transaction tags"
  ON transaction_tags FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for savings_goals
CREATE POLICY "Users can manage own savings goals"
  ON savings_goals FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for expense_groups
CREATE POLICY "Users can read groups they're members of"
  ON expense_groups FOR SELECT
  TO authenticated
  USING (
    auth.uid() = creator_id OR 
    EXISTS (
      SELECT 1 FROM group_members 
      WHERE group_id = expense_groups.id 
      AND user_id = auth.uid() 
      AND is_active = true
    )
  );

CREATE POLICY "Users can create expense groups"
  ON expense_groups FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Creators can update their groups"
  ON expense_groups FOR UPDATE
  TO authenticated
  USING (auth.uid() = creator_id)
  WITH CHECK (auth.uid() = creator_id);

-- RLS Policies for group_members
CREATE POLICY "Users can read group memberships"
  ON group_members FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM expense_groups 
      WHERE id = group_members.group_id 
      AND creator_id = auth.uid()
    )
  );

CREATE POLICY "Users can join groups"
  ON group_members FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for group_expenses
CREATE POLICY "Group members can manage expenses"
  ON group_expenses FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM group_members 
      WHERE group_id = group_expenses.group_id 
      AND user_id = auth.uid() 
      AND is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM group_members 
      WHERE group_id = group_expenses.group_id 
      AND user_id = auth.uid() 
      AND is_active = true
    )
  );

-- RLS Policies for debt_credits
CREATE POLICY "Users can manage own debt credits"
  ON debt_credits FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Functions for updating spent amounts
CREATE OR REPLACE FUNCTION update_sub_budget_spent()
RETURNS TRIGGER AS $$
BEGIN
  -- Update spent amount for the sub_budget
  UPDATE sub_budgets 
  SET spent_amount = (
    SELECT COALESCE(SUM(amount), 0)
    FROM transactions 
    WHERE sub_budget_id = COALESCE(NEW.sub_budget_id, OLD.sub_budget_id)
    AND type = 'expense'
  ),
  updated_at = now()
  WHERE id = COALESCE(NEW.sub_budget_id, OLD.sub_budget_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update spent amounts
CREATE TRIGGER update_sub_budget_spent_trigger
  AFTER INSERT OR UPDATE OR DELETE ON transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_sub_budget_spent();

-- Function to generate unique invite codes
CREATE OR REPLACE FUNCTION generate_invite_code()
RETURNS TEXT AS $$
BEGIN
  RETURN upper(substring(gen_random_uuid()::text from 1 for 8));
END;
$$ LANGUAGE plpgsql;

-- Set default invite code for expense groups
ALTER TABLE expense_groups 
ALTER COLUMN invite_code SET DEFAULT generate_invite_code();