// Aggregate browser entry. Import a component subpath to fetch only that component.
/**
 * LEGACY DRAFT — Web Components with Shadow DOM, frozen.
 *
 * `<prism-button>` and `<prism-dialog>` are the early framework-agnostic draft:
 * they render inside their own Shadow DOM and are NOT built on Base UI. They
 * are kept for backward compatibility only and receive no new components.
 * New work should use `/react/*` (React) or `/browser/*` (prebundled mounts
 * and the Shadow-DOM-free `prism-x-*` light tag shell in `./browser/elements`).
 */
import { definePrismButton } from './prism-button.js';
import { definePrismDialog } from './prism-dialog.js';
import {
  initDocumentTheme,
  readStoredTheme,
  setDocumentTheme,
  type ThemePreference,
  type ThemePreferenceInput,
} from '../core/theme.js';

export { PrismButton, definePrismButton } from './prism-button.js';
export { PrismDialog, definePrismDialog } from './prism-dialog.js';
export type { ButtonSize, ButtonType, ButtonVariant } from './prism-button.js';
export { initDocumentTheme, readStoredTheme, setDocumentTheme } from '../core/theme.js';
export type { ThemePreference, ThemePreferenceInput } from '../core/theme.js';

/** Registers every Prism element. Idempotent. */
export function defineAll(): void {
  definePrismButton();
  definePrismDialog();
}

/**
 * Switches the theme for the whole document and persists the choice.
 * Pass "system" to follow the OS again.
 */
export function setTheme(preference: ThemePreferenceInput): void {
  setDocumentTheme(preference);
}

/** The stored theme preference, or "system" when the user has not chosen. */
export function getTheme(): ThemePreference {
  return readStoredTheme();
}

/**
 * Applies the stored theme to the document. Call once at startup in a host
 * that has no theme provider of its own.
 */
export function initTheme(): void {
  initDocumentTheme();
}
