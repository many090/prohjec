import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseKey);

// Types for our database schema
export interface UserProfile {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  theme_preference: string;
  dark_mode: boolean;
  currency?: string;
  created_at: string;
  updated_at: string;
}

export interface MasterBudget {
  id: string;
  user_id: string;
  name: string;
  total_amount: number;
  period: string;
  start_date: string;
  end_date?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SubBudget {
  id: string;
  user_id: string;
  master_budget_id: string;
  name: string;
  allocated_amount: number;
  spent_amount: number;
  color: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id?: string;
  name: string;
  icon: string;
  color: string;
  is_predefined: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  account_id?: string;
  category_id?: string;
  amount: number;
  description: string;
  transaction_date: string;
  type: 'expense' | 'income' | 'transfer';
  is_settled: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  account_id?: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date?: string;
  description?: string;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface DebtCredit {
  id: string;
  user_id: string;
  counterpart_name: string;
  amount: number;
  description: string;
  type: 'debt' | 'credit';
  is_settled: boolean;
  transaction_date: string;
  settlement_transaction_id?: string;
  created_at: string;
  updated_at: string;
}

export interface ExpenseGroup {
  id: string;
  creator_id: string;
  name: string;
  description?: string;
  invite_code: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  joined_at: string;
  is_active: boolean;
}

export interface GroupExpense {
  id: string;
  group_id: string;
  paid_by: string;
  amount: number;
  description: string;
  expense_date: string;
  split_equally: boolean;
  created_at: string;
  updated_at: string;
}

export interface Account {
  id: string;
  user_id: string;
  name: string;
  type: 'checking' | 'savings' | 'credit' | 'investment' | 'cash';
  balance: number;
  currency: string;
  bank_name?: string;
  account_number?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}