import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';

interface CurrencyContextType {
  currency: string;
  setCurrency: (currency: string) => void;
  formatCurrency: (amount: number) => string;
  getCurrencySymbol: () => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (context === undefined) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}

interface CurrencyProviderProps {
  children: React.ReactNode;
}

const currencyConfig = {
  INR: { symbol: '₹', locale: 'en-IN' },
  USD: { symbol: '$', locale: 'en-US' },
  EUR: { symbol: '€', locale: 'en-EU' },
  GBP: { symbol: '£', locale: 'en-GB' },
  JPY: { symbol: '¥', locale: 'ja-JP' },
  CAD: { symbol: 'C$', locale: 'en-CA' },
  AUD: { symbol: 'A$', locale: 'en-AU' },
};

export function CurrencyProvider({ children }: CurrencyProviderProps) {
  const { profile, updateProfile } = useAuth();
  const [currency, setCurrencyState] = useState('INR');

  useEffect(() => {
    // Load currency from profile or localStorage
    const savedCurrency = profile?.currency || localStorage.getItem('currency') || 'INR';
    setCurrencyState(savedCurrency);
  }, [profile]);

  const setCurrency = async (newCurrency: string) => {
    setCurrencyState(newCurrency);
    localStorage.setItem('currency', newCurrency);
    
    // Update profile if user is logged in
    if (profile) {
      await updateProfile({ currency: newCurrency });
    }
  };

  const formatCurrency = (amount: number) => {
    const config = currencyConfig[currency as keyof typeof currencyConfig] || currencyConfig.INR;
    return new Intl.NumberFormat(config.locale, {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const getCurrencySymbol = () => {
    return currencyConfig[currency as keyof typeof currencyConfig]?.symbol || '₹';
  };

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        formatCurrency,
        getCurrencySymbol,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}