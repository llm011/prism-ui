import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  normalizeThemePreference,
  readStoredTheme,
  resolveTheme,
  storeTheme,
  watchSystemTheme,
  type ThemePreference,
  type ThemePreferenceInput,
} from '../core/theme.js';

export type { ThemePreference, ThemePreferenceInput };

export interface ThemeContextValue {
  /** The user's explicit theme, or follow the OS. */
  preference: ThemePreference;
  /** What is actually rendered after resolving "system". */
  resolved: ReturnType<typeof resolveTheme>;
  setPreference: (next: ThemePreferenceInput) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export interface ThemeProviderProps {
  /** Initial choice. Defaults to the stored preference, else "system". */
  defaultPreference?: ThemePreferenceInput;
  children: ReactNode;
}

/**
 * Chooses a theme and writes `data-prism-theme` on its wrapper element.
 *
 * The kit never touches `<html>` or adds classes, so it will not fight a host
 * that drives dark mode some other way.
 */
export function ThemeProvider({ defaultPreference, children }: ThemeProviderProps) {
  // Normalise a legacy "charcoal-gold" default from older consumers to "dark".
  const [preference, setPreferenceState] = useState<ThemePreference>(() =>
    normalizeThemePreference(defaultPreference ?? readStoredTheme()) ?? 'system');

  const [system, setSystem] = useState(() => resolveTheme('system'));
  useEffect(() => watchSystemTheme(setSystem), []);

  // `preference` is canonicalised on entry, so the only non-system values are
  // the current light/dark names.
  const resolved = preference === 'system' ? system : preference;

  const setPreference = useCallback((next: ThemePreferenceInput) => {
    const canonical = normalizeThemePreference(next) ?? 'system';
    setPreferenceState(canonical);
    storeTheme(canonical);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ preference, resolved, setPreference }),
    [preference, resolved, setPreference],
  );

  return (
    <ThemeContext.Provider value={value}>
      <div data-prism-theme={resolved} className="prism-root">
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

/** Reads the current theme. Must be used inside a `ThemeProvider`. */
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme() must be used inside <ThemeProvider>.');
  return ctx;
}

/** Internal: portal content inherits a Prism provider without requiring one. */
export function useOptionalTheme() { return useContext(ThemeContext); }
