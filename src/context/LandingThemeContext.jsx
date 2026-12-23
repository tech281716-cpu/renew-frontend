import { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'green-hour-theme';
const LandingThemeContext = createContext(null);

function getSavedTheme() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted browsing modes
  }
  return null;
}

function getSystemTheme() {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function LandingThemeProvider({ children }) {
  const [hasExplicitChoice, setHasExplicitChoice] = useState(() => getSavedTheme() !== null);
  const [theme, setThemeState] = useState(() => getSavedTheme() || getSystemTheme());

  useEffect(() => {
    if (hasExplicitChoice || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => {
      setThemeState(e.matches ? 'dark' : 'light');
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [hasExplicitChoice]);

  const setTheme = (nextTheme) => {
    setHasExplicitChoice(true);
    setThemeState(nextTheme);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage access errors in restricted browsing modes
    }
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <LandingThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </LandingThemeContext.Provider>
  );
}

export function useLandingTheme() {
  const ctx = useContext(LandingThemeContext);
  if (!ctx) {
    throw new Error('useLandingTheme must be used within a LandingThemeProvider');
  }
  return ctx;
}

