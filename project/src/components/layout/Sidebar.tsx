import React from 'react';
import {
  Home,
  User,
  TrendingUp,
  Users,
  CreditCard,
  Settings,
  Target,
  DollarSign,
} from 'lucide-react';

interface SidebarProps {
  currentView: string;
  onViewChange: (view: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

const navigation = [
  { id: 'dashboard', name: 'Dashboard', icon: Home },
  { id: 'accounts', name: 'Accounts', icon: User },
  { id: 'transactions', name: 'Transactions', icon: DollarSign },
  { id: 'savings', name: 'Savings Goals', icon: Target },
  { id: 'debts', name: 'Debts & Credits', icon: CreditCard },
];

export function Sidebar({ currentView, onViewChange, isOpen, onClose }: SidebarProps) {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-white dark:bg-gray-800 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 transition-transform duration-300 ease-in-out`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-center h-16 px-6 bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-3">
              <svg
              className="w-8 h-8 text-teal-500"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
              >
              <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 12a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3"
                />
              </svg>
              <span className="text-gray-900 dark:text-white text-xl font-bold">FinTrac</span>
            </div>
          </div>
          

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2 bg-white dark:bg-gray-800">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onViewChange(item.id);
                    onClose();
                  }}
                  className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-all ${
                    isActive
                      ? 'bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-300'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  <Icon className={`mr-3 h-5 w-5 ${isActive ? 'text-teal-600 dark:text-teal-400' : 'text-gray-500'}`} />
                  {item.name}
                </button>
              );
            })}
          </nav>

          {/* Settings */}
          <div className="px-4 py-4 bg-white dark:bg-gray-800">
            <button
              onClick={() => {
                onViewChange('settings');
                onClose();
              }}
              className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-all ${
                currentView === 'settings'
                  ? 'bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              <Settings className="mr-3 h-5 w-5 text-gray-500" />
              Settings
            </button>
          </div>
        </div>
      </div>
    </>
  );
}