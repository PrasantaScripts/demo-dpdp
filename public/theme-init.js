// Runs before the app (a classic script in <head>) so the first paint already
// has the right theme and motion setting. Kept in sync with
// src/components/theme/ThemeProvider.jsx (same storage keys and values).
(function applyStoredAppearance() {
  var root = document.documentElement;
  var theme = 'system';
  var motion = 'system';
  try {
    theme = window.localStorage.getItem('dpdp.theme') || 'system';
    motion = window.localStorage.getItem('dpdp.motion') || 'system';
  } catch (error) {
    // Storage blocked: fall back to the OS preference.
  }
  var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (theme === 'dark' || (theme !== 'light' && prefersDark)) root.classList.add('dark');
  if (motion === 'reduce' || motion === 'full') root.setAttribute('data-motion', motion);
})();
