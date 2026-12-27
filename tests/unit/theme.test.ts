import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  THEME_ATTRIBUTE,
  THEME_STORAGE_KEY,
  normalizeThemePreference,
  readStoredTheme,
  resolveTheme,
  setDocumentTheme,
  storeTheme,
  systemTheme,
  watchSystemTheme,
} from '../../src/core/theme.js';

type Handler = () => void;

/** Installs a controllable matchMedia whose dark-mode answer is `dark`. */
function installMatchMedia(initialDark: boolean) {
  let dark = initialDark;
  const handlers = new Set<Handler>();
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-color-scheme') ? dark : false,
      media: query,
      onchange: null,
      addEventListener: (_type: string, handler: Handler) => handlers.add(handler),
      removeEventListener: (_type: string, handler: Handler) => handlers.delete(handler),
      dispatchEvent: () => true,
    })),
  });
  return {
    flip() {
      dark = !dark;
      handlers.forEach((h) => h());
    },
    handlerCount: () => handlers.size,
  };
}

describe('theme', () => {
  afterEach(() => window.localStorage.clear());

  it('resolves an explicit preference without consulting the OS', () => {
    installMatchMedia(true);
    expect(resolveTheme('light')).toBe('light');
    expect(resolveTheme('dark')).toBe('dark');
  });

  it('follows the OS when the preference is "system"', () => {
    installMatchMedia(false);
    expect(resolveTheme('system')).toBe('light');
    installMatchMedia(true);
    expect(resolveTheme('system')).toBe('dark');
  });

  it('reports the OS theme', () => {
    installMatchMedia(true);
    expect(systemTheme()).toBe('dark');
  });

  it('stores and reads back a preference', () => {
    storeTheme('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(readStoredTheme()).toBe('dark');
  });

  it('maps the legacy charcoal-gold preference to the single dark theme', () => {
    installMatchMedia(false);
    window.localStorage.setItem(THEME_STORAGE_KEY, 'charcoal-gold');
    expect(readStoredTheme()).toBe('dark');
    expect(resolveTheme(readStoredTheme())).toBe('dark');
    // A stored legacy value must not be treated as an explicit old theme.
    expect(resolveTheme('system')).toBe('light');
  });

  it('accepts the legacy value through the programmatic API and canonicalises writes', () => {
    installMatchMedia(true);
    expect(normalizeThemePreference('charcoal-gold')).toBe('dark');
    expect(resolveTheme('charcoal-gold')).toBe('dark');
    storeTheme('charcoal-gold');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('accepts prism-light as an explicit preference and never resolves System to it', () => {
    // The daylight glass theme is opt-in exactly like prism: it normalises,
    // persists and applies, but System still answers light/dark.
    expect(normalizeThemePreference('prism-light')).toBe('prism-light');
    expect(resolveTheme('prism-light')).toBe('prism-light');

    installMatchMedia(false);
    expect(resolveTheme('system')).toBe('light');
    installMatchMedia(true);
    expect(resolveTheme('system')).toBe('dark');

    storeTheme('prism-light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('prism-light');
    expect(readStoredTheme()).toBe('prism-light');
    expect(resolveTheme(readStoredTheme())).toBe('prism-light');
  });

  it('keeps a stored dark choice independent of the OS', () => {
    installMatchMedia(false);
    storeTheme('dark');
    expect(readStoredTheme()).toBe('dark');
    expect(resolveTheme(readStoredTheme())).toBe('dark');
  });

  it('ignores an unusable stored value', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'neon');
    expect(readStoredTheme()).toBe('system');
  });

  it('notifies a subscriber when the OS theme flips, and stops after unsubscribe', () => {
    const media = installMatchMedia(false);
    const seen: string[] = [];
    const stop = watchSystemTheme((t) => seen.push(t));
    media.flip();
    expect(seen).toEqual(['dark']);
    stop();
    expect(media.handlerCount()).toBe(0);
    media.flip();
    expect(seen).toEqual(['dark']);
  });

  it('replaces the document watcher instead of stacking stale preference callbacks', () => {
    const media = installMatchMedia(false);
    setDocumentTheme('system');
    setDocumentTheme('light');
    // Only the latest subscription survives.
    expect(media.handlerCount()).toBe(1);
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('light');

    media.flip(); // OS flips to dark; the stale "system" callback must be gone.
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('light');

    setDocumentTheme('system');
    expect(media.handlerCount()).toBe(1);
    expect(document.documentElement.hasAttribute(THEME_ATTRIBUTE)).toBe(false);
    media.flip();
    expect(document.documentElement.hasAttribute(THEME_ATTRIBUTE)).toBe(false);
  });
});
