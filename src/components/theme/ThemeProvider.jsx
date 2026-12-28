import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

// Light / dark / system theme, and the reduced-motion preference
// (docs/ARCHITECTURE.md §4). public/theme-init.js applies the stored theme
// before the first paint; this provider keeps it in sync afterwards.

export const THEME_STORAGE_KEY = 'dpdp.theme';
export const MOTION_STORAGE_KEY = 'dpdp.motion';
const THEMES = ['light', 'dark', 'system'];
const MOTION_CHOICES = ['system', 'reduce', 'full'];

const ThemeContext = createContext(null);

function readStored(key, allowed, fallback) {
  try {
    const value = window.localStorage.getItem(key);
    return allowed.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function writeStored(key, value) {
  try { window.localStorage.setItem(key, value); } catch { /* private mode: the choice lasts this visit only */ }
}

function systemPrefersDark() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => readStored(THEME_STORAGE_KEY, THEMES, 'system'));
  const [motion, setMotionState] = useState(() => readStored(MOTION_STORAGE_KEY, MOTION_CHOICES, 'system'));
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  // Follow the OS while the choice is "system".
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event) => setSystemDark(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
  }, [resolvedTheme]);

  useEffect(() => {
    const root = document.documentElement;
    if (motion === 'system') root.removeAttribute('data-motion');
    else root.setAttribute('data-motion', motion);
  }, [motion]);

  const setTheme = useCallback((nextTheme) => {
    if (!THEMES.includes(nextTheme)) return;
    writeStored(THEME_STORAGE_KEY, nextTheme);
    setThemeState(nextTheme);
  }, []);

  const setMotion = useCallback((nextMotion) => {
    if (!MOTION_CHOICES.includes(nextMotion)) return;
    writeStored(MOTION_STORAGE_KEY, nextMotion);
    setMotionState(nextMotion);
  }, []);

  const value = useMemo(
    () => ({ theme, resolvedTheme, setTheme, motion, setMotion }),
    [theme, resolvedTheme, setTheme, motion, setMotion]
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** { theme: 'light'|'dark'|'system', resolvedTheme: 'light'|'dark', setTheme, motion, setMotion } */
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>');
  return context;
}

/** True when motion should be reduced (OS setting or the Appearance override). */
export function prefersReducedMotion() {
  const override = document.documentElement.getAttribute('data-motion');
  if (override === 'reduce') return true;
  if (override === 'full') return false;
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
