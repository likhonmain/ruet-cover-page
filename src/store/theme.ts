import { atomWithStorage } from 'jotai/utils';
import {
  applyTheme,
  DEFAULT_THEME,
  getManualTheme,
  getSystemTheme,
  THEME_KEY,
  type Theme,
} from '@/lib/theme';

export const themeAtom = atomWithStorage<Theme | 'auto'>(
  THEME_KEY,
  DEFAULT_THEME,
  {
    getItem: (key, initialValue) => {
      const savedTheme = localStorage.getItem(key);
      return (savedTheme && getManualTheme(savedTheme)) || initialValue;
    },
    setItem: (key, value) => {
      localStorage.setItem(key, value);
      applyTheme(getManualTheme(value) ?? getSystemTheme());
    },
    removeItem: (key) => localStorage.removeItem(key),
    subscribe: (key, callback, initialValue) => {
      if (
        typeof window === 'undefined' ||
        typeof window.addEventListener === 'undefined'
      ) {
        return () => {};
      }
      window.addEventListener('storage', (e) => {
        if (e.storageArea === localStorage && e.key === key) {
          const newValue = e.newValue;
          callback((newValue && getManualTheme(newValue)) || initialValue);
        }
      });
      return () => {};
    },
  },
  { getOnInit: true },
);
