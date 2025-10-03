import React, { useState, useEffect } from 'react';
import { Plus, CreditCard as Edit2, Trash2, Wallet, DollarSign, AlertCircle } from 'lucide-react';
import { supabase, MasterBudget, SubBudget } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { useCurrency } from '../../contexts/CurrencyContext';

export function BudgetsView() {
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const [masterBudgets, setMasterBudgets] = useState<MasterBudget[]>([]);
  const [subBudgets, setSubBudgets] = useState<SubBudget[]>([]);
  const [loading, setLoading] = useState(true);
  const [showMasterForm, setShowMasterForm] = useState(false);
  const [showSubForm, setShowSubForm] = useState(false);
  const [selectedMasterBudget, setSelectedMasterBudget] = useState<string>('');
  const [editingBudget, setEditingBudget] = useState<MasterBudget | SubBudget | null>(null);

  // Form states
  const [masterBudgetForm, setMasterBudgetForm] = useState({
    name: '',
    total_amount: '',
    period: 'monthly',
    start_date: new Date().toISOString().split('T')[0],
    end_date: ''
  });

  const [subBudgetForm, setSubBudgetForm] = useState({
    name: '',
    allocated_amount: '',
    master_budget_id: '',
    color: '#3B82F6'
  });

  useEffect(() => {
    if (user) {
      fetchBudgets();
    }
  }, [user]);

  const fetchBudgets = async () => {
    if (!user) return;

    try {
      const [masterResponse, subResponse] = await Promise.all([
        supabase.from('master_budgets').select('*').eq('user_id', user.id).eq('is_active', true).order('created_at', { ascending: false }),
        supabase.from('sub_budgets').select('*').eq('user_id', user.id).eq('is_active', true).order('created_at', { ascending: false })
      ]);

      setMasterBudgets(masterResponse.data || []);
      setSubBudgets(subResponse.data || []);
    } catch (error) {
      console.error('Error fetching budgets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMasterBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('master_budgets')
        .insert({
          user_id: user.id,
          name: masterBudgetForm.name,
          total_amount: parseFloat(masterBudgetForm.total_amount),
          period: masterBudgetForm.period,
          start_date: masterBudgetForm.start_date,
          end_date: masterBudgetForm.end_date || null
        })
        .select()
        .single();

      if (error) throw error;

      setMasterBudgets([data, ...masterBudgets]);
      setShowMasterForm(false);
      setMasterBudgetForm({
        name: '',
        total_amount: '',
        period: 'monthly',
        start_date: new Date().toISOString().split('T')[0],
        end_date: ''
      });
    } catch (error) {
      console.error('Error creating master budget:', error);
    }
  };

  const handleCreateSubBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const masterBudget = masterBudgets.find(b => b.id === subBudgetForm.master_budget_id);
    if (!masterBudget) return;

    // Validate that sub-budget allocation doesn't exceed master budget
    const existingSubBudgets = subBudgets.filter(sb => sb.master_budget_id === subBudgetForm.master_budget_id);
    const totalAllocated = existingSubBudgets.reduce((sum, sb) => sum + sb.allocated_amount, 0);
    const newAllocation = parseFloat(subBudgetForm.allocated_amount);

    if (totalAllocated + newAllocation > masterBudget.total_amount) {
      alert(`Cannot allocate $${newAllocation}. Remaining budget: $${masterBudget.total_amount - totalAllocated}`);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('sub_budgets')
        .insert({
          user_id: user.id,
          master_budget_id: subBudgetForm.master_budget_id,
          name: subBudgetForm.name,
          allocated_amount: newAllocation,
          color: subBudgetForm.color
        })
        .select()
        .single();

      if (error) throw error;

      setSubBudgets([data, ...subBudgets]);
      setShowSubForm(false);
      setSubBudgetForm({
        name: '',
        allocated_amount: '',
        master_budget_id: '',
        color: '#3B82F6'
      });
    } catch (error) {
      console.error('Error creating sub budget:', error);
    }
  };

  const getProgressPercentage = (spent: number, allocated: number) => {
    if (allocated === 0) return 0;
    return Math.min((spent / allocated) * 100, 100);
  };

  const getRemainingBudget = (masterBudgetId: string) => {
    const masterBudget = masterBudgets.find(b => b.id === masterBudgetId);
    if (!masterBudget) return 0;

    const allocatedAmount = subBudgets
      .filter(sb => sb.master_budget_id === masterBudgetId)
      .reduce((sum, sb) => sum + sb.allocated_amount, 0);

    return masterBudget.total_amount - allocatedAmount;
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6 animate-pulse">
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-48"></div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-gray-200 dark:bg-gray-700 h-64 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Budgets</h1>
        <div className="mt-4 sm:mt-0 flex space-x-3">
          <button
            onClick={() => setShowMasterForm(true)}
            className="inline-flex items-center px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
          >
            <Plus className="h-4 w-4 mr-2" />
            Master Budget
          </button>
          <button
            onClick={() => setShowSubForm(true)}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4 mr-2" />
            Sub Budget
          </button>
        </div>
      </div>

      {/* Master Budgets */}
      <div className="space-y-6">
        {masterBudgets.map((masterBudget) => {
          const relatedSubBudgets = subBudgets.filter(sb => sb.master_budget_id === masterBudget.id);
          const totalAllocated = relatedSubBudgets.reduce((sum, sb) => sum + sb.allocated_amount, 0);
          const totalSpent = relatedSubBudgets.reduce((sum, sb) => sum + sb.spent_amount, 0);
          const remaining = getRemainingBudget(masterBudget.id);

          return (
            <div key={masterBudget.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
              {/* Master Budget Header */}
              <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-teal-100 dark:bg-teal-900/20 rounded-full">
                      <Wallet className="h-6 w-6 text-teal-600" />
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                        {masterBudget.name}
                      </h2>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {masterBudget.period} • {new Date(masterBudget.start_date).toLocaleDateString()}
                        {masterBudget.end_date && ` - ${new Date(masterBudget.end_date).toLocaleDateString()}`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {formatCurrency(masterBudget.total_amount)}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {formatCurrency(remaining)} remaining
                    </p>
                  </div>
                </div>

                {/* Budget Summary */}
                <div className="mt-4 grid grid-cols-3 gap-4">
                  <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <p className="text-sm text-gray-600 dark:text-gray-400">Allocated</p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {formatCurrency(totalAllocated)}
                    </p>
                  </div>
                  <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <p className="text-sm text-gray-600 dark:text-gray-400">Spent</p>
                    <p className="text-lg font-semibold text-red-600">
                      {formatCurrency(totalSpent)}
                    </p>
                  </div>
                  <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <p className="text-sm text-gray-600 dark:text-gray-400">Remaining</p>
                    <p className="text-lg font-semibold text-green-600">
                      {formatCurrency(totalAllocated - totalSpent)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Sub Budgets */}
              <div className="p-6">
                {relatedSubBudgets.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {relatedSubBudgets.map((subBudget) => {
                      const progress = getProgressPercentage(subBudget.spent_amount, subBudget.allocated_amount);
                      return (
                        <div key={subBudget.id} className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-2">
                              <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: subBudget.color }}
                              />
                              <h3 className="font-medium text-gray-900 dark:text-white">
                                {subBudget.name}
                              </h3>
                            </div>
                            <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                              <Edit2 className="h-4 w-4" />
                            </button>
                          </div>
                          
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600 dark:text-gray-400">Progress</span>
                              <span className="text-gray-900 dark:text-white">
                                {formatCurrency(subBudget.spent_amount)} / {formatCurrency(subBudget.allocated_amount)}
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                              <div
                                className={`h-2 rounded-full transition-all ${
                                  progress > 90 ? 'bg-red-500' : progress > 70 ? 'bg-yellow-500' : 'bg-green-500'
                                }`}
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {Math.round(progress)}% used
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <DollarSign className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500 dark:text-gray-400">No sub-budgets created yet</p>
                    <button
                      onClick={() => {
                        setSubBudgetForm({ ...subBudgetForm, master_budget_id: masterBudget.id });
                        setShowSubForm(true);
                      }}
                      className="mt-2 text-teal-600 hover:text-teal-700 text-sm font-medium"
                    >
                      Create your first sub-budget
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {masterBudgets.length === 0 && (
          <div className="text-center py-12">
            <Wallet className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No budgets yet</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              Create your first master budget to start tracking your expenses
            </p>
            <button
              onClick={() => setShowMasterForm(true)}
              className="inline-flex items-center px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Master Budget
            </button>
          </div>
        )}
      </div>

      {/* Master Budget Form Modal */}
      {showMasterForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Create Master Budget
            </h3>
            <form onSubmit={handleCreateMasterBudget} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Budget Name
                </label>
                <input
                  type="text"
                  required
                  value={masterBudgetForm.name}
                  onChange={(e) => setMasterBudgetForm({ ...masterBudgetForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="e.g., Monthly Budget"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Total Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={masterBudgetForm.total_amount}
                  onChange={(e) => setMasterBudgetForm({ ...masterBudgetForm, total_amount: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Period
                </label>
                <select
                  value={masterBudgetForm.period}
                  onChange={(e) => setMasterBudgetForm({ ...masterBudgetForm, period: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  required
                  value={masterBudgetForm.start_date}
                  onChange={(e) => setMasterBudgetForm({ ...masterBudgetForm, start_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowMasterForm(false)}
                  className="flex-1 px-4 py-2 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
                >
                  Create Budget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sub Budget Form Modal */}
      {showSubForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Create Sub Budget
            </h3>
            <form onSubmit={handleCreateSubBudget} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Master Budget
                </label>
                <select
                  required
                  value={subBudgetForm.master_budget_id}
                  onChange={(e) => setSubBudgetForm({ ...subBudgetForm, master_budget_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Select a master budget</option>
                  {masterBudgets.map((budget) => (
                    <option key={budget.id} value={budget.id}>
                      {budget.name} (${getRemainingBudget(budget.id)} remaining)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Sub Budget Name
                </label>
                <input
                  type="text"
                  required
                  value={subBudgetForm.name}
                  onChange={(e) => setSubBudgetForm({ ...subBudgetForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="e.g., Groceries"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Allocated Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={subBudgetForm.allocated_amount}
                  onChange={(e) => setSubBudgetForm({ ...subBudgetForm, allocated_amount: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="0.00"
                />
                {subBudgetForm.master_budget_id && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Available: {formatCurrency(getRemainingBudget(subBudgetForm.master_budget_id))}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Color
                </label>
                <input
                  type="color"
                  value={subBudgetForm.color}
                  onChange={(e) => setSubBudgetForm({ ...subBudgetForm, color: e.target.value })}
                  className="w-full h-10 border border-gray-300 dark:border-gray-600 rounded-lg"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowSubForm(false)}
                  className="flex-1 px-4 py-2 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Create Sub Budget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}