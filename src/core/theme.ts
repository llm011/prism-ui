/**
 * Theme control shared by the React and custom-element entries.
 *
 * A theme is chosen in this order:
 *   1. An explicit `data-prism-theme="light|dark"` on the element (or an ancestor).
 *   2. A stored preference in `localStorage` under `prism-ui.theme`.
 *   3. The OS `prefers-color-scheme`.
 *
 * The charcoal-gold palette is the single dark theme, so the legacy
 * `charcoal-gold` preference/attribute value is accepted and mapped to `dark`.
 * `prism` (棱镜, night glass) and `prism-light` (day glass) are explicit,
 * opt-in palettes; System never resolves to either.
 *
 * The kit never writes a class on `<html>`; it only sets its own attribute on
 * the element it was asked to theme. That keeps it from fighting a host's own
 * dark-mode strategy (for example a `.dark` class).
 */

import type { ThemeName } from '../tokens/source.js';

export type ThemePreference = ThemeName | 'system';

/**
 * Preference values accepted from existing consumers. `charcoal-gold` is
 * retired but still accepted at runtime and mapped to `dark`.
 */
export type ThemePreferenceInput = ThemePreference | 'charcoal-gold';

export const THEME_ATTRIBUTE = 'data-prism-theme';
export const THEME_STORAGE_KEY = 'prism-ui.theme';

const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';

/**
 * Maps values from older builds to the current preference union. The only
 * retired value is `charcoal-gold`, which is now the dark palette.
 */
export function normalizeThemePreference(value: string | null | undefined): ThemePreference | null {
  if (
    value === 'light' ||
    value === 'dark' ||
    value === 'prism' ||
    value === 'prism-light' ||
    value === 'system'
  ) {
    return value;
  }
  if (value === 'charcoal-gold') return 'dark';
  return null;
}

export function resolveTheme(preference: ThemePreferenceInput): ThemeName {
  // Normalise first so a legacy "charcoal-gold" choice resolves as dark even
  // when passed programmatically by an existing consumer.
  const canonical = normalizeThemePreference(preference) ?? 'system';
  if (canonical !== 'system') return canonical;
  if (isBrowser && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

/** Reads a stored preference. Returns "system" when nothing usable is stored. */
export function readStoredTheme(): ThemePreference {
  if (!isBrowser) return 'system';
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    const stored = normalizeThemePreference(raw);
    if (stored) {
      // One-time migration: charcoal-gold is now the single dark theme.
      if (raw === 'charcoal-gold') {
        try {
          window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
        } catch {
          // Keep the mapped value for this view even if rewriting fails.
        }
      }
      return stored;
    }
  } catch {
    // Storage can be unavailable (private mode, blocked third-party context).
  }
  return 'system';
}

export function storeTheme(preference: ThemePreferenceInput): void {
  if (!isBrowser) return;
  // Persist the canonical value so a legacy "charcoal-gold" write is folded
  // into "dark" immediately rather than lingering as a retired preference.
  const canonical = normalizeThemePreference(preference) ?? 'system';
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, canonical);
  } catch {
    // Ignore: the preference still applies for this page view.
  }
}

/**
 * Applies a resolved theme to an element by setting `data-prism-theme`.
 * Pass `null` to remove the attribute so the OS preference takes over.
 */
export function applyTheme(element: Element, theme: ThemeName | null): void {
  if (theme === null) element.removeAttribute(THEME_ATTRIBUTE);
  else element.setAttribute(THEME_ATTRIBUTE, theme);
}

/**
 * Watches the OS color scheme and calls `onChange` when it flips.
 * Returns an unsubscribe function. Safe to call during SSR.
 */
export function watchSystemTheme(onChange: (theme: 'light' | 'dark') => void): () => void {
  if (!isBrowser || typeof window.matchMedia !== 'function') return () => {};
  const query = window.matchMedia('(prefers-color-scheme: dark)');
  // Re-read the OS answer in the handler rather than trusting the snapshot
  // taken at subscribe time.
  const handler = () => onChange(systemTheme());
  query.addEventListener('change', handler);
  return () => query.removeEventListener('change', handler);
}

/** Current OS theme, or "light" when unavailable. */
export function systemTheme(): 'light' | 'dark' {
  if (!isBrowser || typeof window.matchMedia !== 'function') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Applies a preference to `<html>` without storing it, and keeps following the
 * OS while the preference is "system". Returns an unsubscribe function.
 */
export function applyDocumentTheme(preference: ThemePreferenceInput): () => void {
  if (!isBrowser) return () => {};
  const canonical = normalizeThemePreference(preference) ?? 'system';
  const root = document.documentElement;
  applyTheme(root, canonical === 'system' ? null : canonical);
  return watchSystemTheme(() => {
    if (canonical === 'system') applyTheme(root, null);
  });
}

/**
 * The single OS watcher owned by the imperative document-theme helpers.
 * Re-selecting a preference must replace the previous subscription; otherwise
 * earlier callbacks (for example one captured while the preference was
 * "system") keep firing and can undo a later explicit choice.
 */
let activeDocumentUnsubscribe: (() => void) | null = null;

function replaceDocumentTheme(preference: ThemePreferenceInput): () => void {
  activeDocumentUnsubscribe?.();
  activeDocumentUnsubscribe = applyDocumentTheme(preference);
  return activeDocumentUnsubscribe;
}

/**
 * Convenience for non-React hosts: stores the preference and applies it to
 * `<html>`. Returns an unsubscribe function for the OS watcher. Repeated
 * calls replace the previous document watcher.
 */
export function setDocumentTheme(preference: ThemePreferenceInput): () => void {
  storeTheme(preference);
  return replaceDocumentTheme(preference);
}

/**
 * Applies the stored preference to `<html>`, for hosts that have no theme
 * provider of their own. Call once at startup so a choice made on an earlier
 * page view survives navigation.
 */
export function initDocumentTheme(): () => void {
  return replaceDocumentTheme(readStoredTheme());
}
