'use client';

import { useSyncExternalStore } from 'react';
import type { Settings } from '@/lib/types';

const subscribe = (callback: () => void) => { window.addEventListener('salemax:theme', callback); window.addEventListener('storage', callback); return () => { window.removeEventListener('salemax:theme', callback); window.removeEventListener('storage', callback); }; };
const server = () => '';
export function useVisitorTheme(settings: Settings, preview: boolean) {
  const key = preview ? 'salemax-preview-theme' : 'salemax-visitor-theme';
  const preference = useSyncExternalStore(subscribe, () => { try { return localStorage.getItem(key) || ''; } catch { return ''; } }, server);
  const mode = settings.utilities?.show_theme_toggle && ['light', 'dark'].includes(preference) ? preference : settings.theme?.mode || 'light';
  const choose = (value: string) => { try { localStorage.setItem(key, value); } catch { /* Private storage may be unavailable. */ } window.dispatchEvent(new Event('salemax:theme')); };
  return { mode, choose };
}
export function VisitorThemeToggle({ settings, preview }: { settings: Settings; preview: boolean }) {
  const { mode, choose } = useVisitorTheme(settings, preview);
  if (!settings.utilities?.show_theme_toggle) return null;
  return <div className="visitor-theme-toggle" role="group" aria-label={settings.utilities.light_label + ' / ' + settings.utilities.dark_label}>{(['light', 'dark'] as const).map(value => <button type="button" key={value} aria-pressed={mode === value} onClick={() => choose(value)}>{value === 'light' ? '☀' : '☾'} <span>{value === 'light' ? settings.utilities?.light_label : settings.utilities?.dark_label}</span></button>)}</div>;
}

/** Compact sun/moon switch for the header. */
export function HeaderThemeToggle({ settings, preview }: { settings: Settings; preview: boolean }) {
  const { mode, choose } = useVisitorTheme(settings, preview);
  if (!settings.utilities?.show_theme_toggle) return null;
  const next = mode === 'dark' ? 'light' : 'dark';
  const label = next === 'light' ? settings.utilities?.light_label || 'Light' : settings.utilities?.dark_label || 'Dark';
  return <button type="button" className="header-theme-toggle" onClick={() => choose(next)} aria-label={label} title={label} data-mode={mode}>
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {mode === 'dark'
        ? <><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></>
        : <path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a7 7 0 0 0 10.7 10.7Z" />}
    </svg>
  </button>;
}
