/**
 * Light/dark theme. The saved preference is "system", "light" or "dark";
 * the resolved value is written to <html data-theme> for the CSS.
 * (index.html runs a tiny inline copy of this before first paint to avoid a flash.)
 */

import { getState } from './storage.js';

const media = window.matchMedia('(prefers-color-scheme: dark)');

export function resolvedTheme() {
  const pref = getState().settings.theme;
  return pref === 'system' ? (media.matches ? 'dark' : 'light') : pref;
}

export function applyTheme() {
  const theme = resolvedTheme();
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#0d1312' : '#f5f7f6');
  const toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    toggle.dataset.mode = theme;
  }
}

/** Follow OS changes while the preference is "system". */
export function watchSystemTheme() {
  media.addEventListener('change', () => {
    if (getState().settings.theme === 'system') applyTheme();
  });
}
