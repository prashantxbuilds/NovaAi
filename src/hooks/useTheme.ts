import { useCallback, useEffect, useState } from 'react';
import type { ResolvedTheme } from '../types/chat';

const THEME_STORAGE_KEY = 'nova-theme';

function readInitialTheme(): ResolvedTheme {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

export function useTheme() {
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(readInitialTheme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, resolvedTheme);
    } catch {
      // Ignore storage access errors
    }
  }, [resolvedTheme]);

  const toggleTheme = useCallback(() => {
    setResolvedTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return {
    resolvedTheme,
    setTheme: setResolvedTheme,
    toggleTheme,
  };
}
