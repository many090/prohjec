import React, { useState, useEffect } from 'react';
import { Plus, CreditCard, TrendingUp, TrendingDown, Clock, Check, X, User, Calendar, DollarSign, CreditCard as Edit2, Trash2 } from 'lucide-react';
import { supabase, DebtCredit } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { useCurrency } from '../../contexts/CurrencyContext';

export function DebtsView() {
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const [debtsCredits, setDebtsCredits] = useState<DebtCredit[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [debtForm, setDebtForm] = useState({
    counterpart_name: '',
    amount: '',
    description: '',
    type: 'debt' as 'debt' | 'credit',
    transaction_date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    if (user) {
      fetchDebtsCredits();
    }
  }, [user]);

  const fetchDebtsCredits = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('debt_credits')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDebtsCredits(data || []);
    } catch (error) {
      console.error('Error fetching debts/credits:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDebtCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('debt_credits')
        .insert({
          user_id: user.id,
          counterpart_name: debtForm.counterpart_name,
          amount: parseFloat(debtForm.amount),
          description: debtForm.description,
          type: debtForm.type,
          transaction_date: debtForm.transaction_date
        })
        .select()
        .single();

      if (error) throw error;

      setDebtsCredits([data, ...debtsCredits]);
      setShowForm(false);
      setDebtForm({
        counterpart_name: '',
        amount: '',
        description: '',
        type: 'debt',
        transaction_date: new Date().toISOString().split('T')[0]
      });
    } catch (error) {
      console.error('Error creating debt/credit:', error);
    }
  };

  const handleSettleDebt = async (id: string) => {
    try {
      const debtCredit = debtsCredits.find(item => item.id === id);
      if (!debtCredit || !user) return;

      // Get user's default account (first active account)
      const { data: accounts, error: accountError } = await supabase
        .from('accounts')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .limit(1);

      if (accountError) throw accountError;

      const defaultAccount = accounts?.[0];
      if (!defaultAccount) {
        alert('Please create an account first to record this transaction.');
        return;
      }

      // Create a transaction record
      const transactionType = debtCredit.type === 'debt' ? 'expense' : 'income';
      const { data: transaction, error: transactionError } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          account_id: defaultAccount.id,
          amount: debtCredit.amount,
          description: `${debtCredit.type === 'debt' ? 'Paid' : 'Received'}: ${debtCredit.description} - ${debtCredit.counterpart_name}`,
          transaction_date: new Date().toISOString().split('T')[0],
          type: transactionType,
          is_settled: true
        })
        .select()
        .single();

      if (transactionError) throw transactionError;

      // Update account balance
      const newBalance = debtCredit.type === 'debt'
        ? defaultAccount.balance - debtCredit.amount
        : defaultAccount.balance + debtCredit.amount;

      const { error: balanceError } = await supabase
        .from('accounts')
        .update({ balance: newBalance })
        .eq('id', defaultAccount.id);

      if (balanceError) throw balanceError;

      // Update debt/credit as settled with transaction reference
      const { data, error } = await supabase
        .from('debt_credits')
        .update({
          is_settled: true,
          settlement_transaction_id: transaction.id
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      setDebtsCredits(debtsCredits.map(item =>
        item.id === id ? data : item
      ));
    } catch (error) {
      console.error('Error settling debt:', error);
      alert('Failed to settle. Please try again.');
    }
  };

  const handleDeleteDebt = async (id: string) => {
    if (!confirm('Are you sure you want to delete this record?')) return;

    try {
      const { error } = await supabase
        .from('debt_credits')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setDebtsCredits(debtsCredits.filter(item => item.id !== id));
    } catch (error) {
      console.error('Error deleting debt/credit:', error);
    }
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6 animate-pulse">
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-48"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-gray-200 dark:bg-gray-700 h-64 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  const activeDebts = debtsCredits.filter(item => !item.is_settled && item.type === 'debt');
  const activeCredits = debtsCredits.filter(item => !item.is_settled && item.type === 'credit');
  const settledItems = debtsCredits.filter(item => item.is_settled);

  const totalDebt = activeDebts.reduce((sum, debt) => sum + debt.amount, 0);
  const totalCredit = activeCredits.reduce((sum, credit) => sum + credit.amount, 0);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Debts & Credits</h1>
        <button
          onClick={() => setShowForm(true)}
          className="mt-4 sm:mt-0 inline-flex items-center px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Debt/Credit
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400">You Owe</p>
              <p className="text-2xl font-bold text-red-600">{formatCurrency(totalDebt)}</p>
            </div>
            <TrendingDown className="h-8 w-8 text-red-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400">Owed to You</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(totalCredit)}</p>
            </div>
            <TrendingUp className="h-8 w-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400">Net Balance</p>
              <p className={`text-2xl font-bold ${totalCredit - totalDebt >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(totalCredit - totalDebt)}
              </p>
            </div>
            <DollarSign className={`h-8 w-8 ${totalCredit - totalDebt >= 0 ? 'text-green-600' : 'text-red-600'}`} />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400">Settled</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{settledItems.length}</p>
            </div>
            <Check className="h-8 w-8 text-gray-600" />
          </div>
        </div>
      </div>

      {/* Active Debts */}
      {activeDebts.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Money You Owe</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeDebts.map((debt) => (
              <div key={debt.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-red-200 dark:border-red-800 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded-full">
                      <User className="h-5 w-5 text-red-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{debt.counterpart_name}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">You owe</p>
                    </div>
                  </div>
                  <div className="flex space-x-1">
                    <button
                      onClick={() => handleSettleDebt(debt.id)}
                      className="p-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors"
                      title="Mark as settled"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteDebt(debt.id)}
                      className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-2xl font-bold text-red-600">{formatCurrency(debt.amount)}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{debt.description}</p>
                  </div>

                  <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                    <Calendar className="h-4 w-4 mr-2" />
                    {new Date(debt.transaction_date).toLocaleDateString()}
                  </div>

                  <button
                    onClick={() => handleSettleDebt(debt.id)}
                    className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    Mark as Paid
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Credits */}
      {activeCredits.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Money Owed to You</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeCredits.map((credit) => (
              <div key={credit.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-green-200 dark:border-green-800 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-full">
                      <User className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{credit.counterpart_name}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Owes you</p>
                    </div>
                  </div>
                  <div className="flex space-x-1">
                    <button
                      onClick={() => handleSettleDebt(credit.id)}
                      className="p-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors"
                      title="Mark as settled"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteDebt(credit.id)}
                      className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-2xl font-bold text-green-600">{formatCurrency(credit.amount)}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{credit.description}</p>
                  </div>

                  <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                    <Calendar className="h-4 w-4 mr-2" />
                    {new Date(credit.transaction_date).toLocaleDateString()}
                  </div>

                  <button
                    onClick={() => handleSettleDebt(credit.id)}
                    className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Mark as Received
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Settled Items */}
      {settledItems.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Settled</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {settledItems.map((item) => (
              <div key={item.id} className="bg-gray-50 dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-gray-600 p-6 opacity-75">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-gray-100 dark:bg-gray-600 rounded-full">
                      <Check className="h-5 w-5 text-gray-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{item.counterpart_name}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {item.type === 'debt' ? 'You owed' : 'Owed you'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteDebt(item.id)}
                    className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-xl font-bold text-gray-600">{formatCurrency(item.amount)}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{item.description}</p>
                  </div>

                  <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                    <Calendar className="h-4 w-4 mr-2" />
                    {new Date(item.transaction_date).toLocaleDateString()}
                  </div>

                  <div className="text-center text-sm text-green-600 font-medium">
                    ✓ Settled
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {debtsCredits.length === 0 && (
        <div className="text-center py-12">
          <CreditCard className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No debts or credits yet</h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            Keep track of money you owe or are owed by friends and family
          </p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Your First Record
          </button>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Add Debt/Credit
            </h3>
            <form onSubmit={handleCreateDebtCredit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Type
                </label>
                <select
                  value={debtForm.type}
                  onChange={(e) => setDebtForm({ ...debtForm, type: e.target.value as 'debt' | 'credit' })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="debt">I owe money (Debt)</option>
                  <option value="credit">Someone owes me (Credit)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Person's Name
                </label>
                <input
                  type="text"
                  required
                  value={debtForm.counterpart_name}
                  onChange={(e) => setDebtForm({ ...debtForm, counterpart_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="e.g., John Doe"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={debtForm.amount}
                  onChange={(e) => setDebtForm({ ...debtForm, amount: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  required
                  value={debtForm.description}
                  onChange={(e) => setDebtForm({ ...debtForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="What was this for?"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={debtForm.transaction_date}
                  onChange={(e) => setDebtForm({ ...debtForm, transaction_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 px-4 py-2 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
                >
                  Add Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}