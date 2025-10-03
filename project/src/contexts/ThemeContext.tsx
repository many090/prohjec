import React, { createContext, useContext, useEffect, useState } from 'react';

interface ThemeContextType {
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  theme: string;
  setTheme: (theme: string) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

interface ThemeProviderProps {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [theme, setTheme] = useState('blue');

  useEffect(() => {
    // Load theme preferences from localStorage
    const savedDarkMode = localStorage.getItem('darkMode') === 'true';
    const savedTheme = localStorage.getItem('theme') || 'blue';
    
    setIsDarkMode(savedDarkMode);
    setTheme(savedTheme);
    
    // Apply initial theme
    applyTheme(savedDarkMode, savedTheme);
  }, []);

  const applyTheme = (darkMode: boolean, currentTheme: string) => {
    const root = document.documentElement;
    
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    // Apply theme colors
    const themeColors = getThemeColors(currentTheme);
    Object.entries(themeColors).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
  };

  const getThemeColors = (themeName: string) => {
    const themes = {
      blue: {
        '--primary-50': '#EFF6FF',
        '--primary-100': '#DBEAFE',
        '--primary-500': '#3B82F6',
        '--primary-600': '#2563EB',
        '--primary-700': '#1D4ED8',
        '--primary-900': '#1E3A8A',
      },
      green: {
        '--primary-50': '#F0FDF4',
        '--primary-100': '#DCFCE7',
        '--primary-500': '#22C55E',
        '--primary-600': '#16A34A',
        '--primary-700': '#15803D',
        '--primary-900': '#14532D',
      },
      purple: {
        '--primary-50': '#FAF5FF',
        '--primary-100': '#F3E8FF',
        '--primary-500': '#A855F7',
        '--primary-600': '#9333EA',
        '--primary-700': '#7C3AED',
        '--primary-900': '#581C87',
      },
    };
    return themes[themeName as keyof typeof themes] || themes.blue;
  };

  const toggleDarkMode = () => {
    const newDarkMode = !isDarkMode;
    setIsDarkMode(newDarkMode);
    localStorage.setItem('darkMode', newDarkMode.toString());
    applyTheme(newDarkMode, theme);
  };

  const updateTheme = (newTheme: string) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    applyTheme(isDarkMode, newTheme);
  };

  return (
    <ThemeContext.Provider
      value={{
        isDarkMode,
        toggleDarkMode,
        theme,
        setTheme: updateTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}