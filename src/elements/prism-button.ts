/**
 * LEGACY DRAFT (frozen): kept for backward compatibility, not built on Base UI.
 * Prefer `/react/*` or `/browser/*` (see `src/browser/custom-elements.ts` for the
 * Shadow-DOM-free `prism-x-*` tags).
 *
 * `<prism-button>` — a framework-agnostic button.
 *
 * Attributes:
 *   variant  "secondary" | "primary" | "danger"   (default "secondary")
 *   size     "sm" | "md" | "lg"                   (default "md")
 *   disabled boolean attribute
 *   type     "button" | "submit" | "reset"        (default "button")
 *
 * Events:
 *   click    the native click event, composed so it crosses the shadow boundary.
 *
 * The label is taken from the element's light DOM text content.
 */
import { applyComponentStyles } from '../core/styles.js';

export class PrismButton extends HTMLElement {
  static formAssociated = true;
  static observedAttributes = ['variant', 'size', 'disabled', 'type'];

  private button: HTMLButtonElement | null = null;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    if (this.button) return;
    const root = this.shadowRoot!;
    applyComponentStyles(root);
    root.innerHTML = `
      <button part="button" class="prism-button prism-root">
        <slot></slot>
      </button>
    `;
    this.button = root.querySelector('button');
    this.sync();
  }

  attributeChangedCallback() {
    this.sync();
  }

  private sync() {
    const button = this.button;
    if (!button) return;
    button.dataset.variant = this.variant;
    button.dataset.size = this.size;
    button.type = this.type;
    button.disabled = this.disabled;
  }

  get variant(): ButtonVariant {
    return readEnum(this.getAttribute('variant'), BUTTON_VARIANTS, 'secondary');
  }
  set variant(value: ButtonVariant | null | undefined) {
    writeEnum(this, 'variant', BUTTON_VARIANTS, value, 'secondary');
  }

  get size(): ButtonSize {
    return readEnum(this.getAttribute('size'), BUTTON_SIZES, 'md');
  }
  set size(value: ButtonSize | null | undefined) {
    writeEnum(this, 'size', BUTTON_SIZES, value, 'md');
  }

  get type(): ButtonType {
    return readEnum(this.getAttribute('type'), BUTTON_TYPES, 'button');
  }
  set type(value: ButtonType | null | undefined) {
    writeEnum(this, 'type', BUTTON_TYPES, value, 'button');
  }

  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }
  set disabled(value: boolean) {
    this.toggleAttribute('disabled', Boolean(value));
  }
}

export const BUTTON_VARIANTS = ['secondary', 'primary', 'danger'] as const;
export type ButtonVariant = (typeof BUTTON_VARIANTS)[number];
export const BUTTON_SIZES = ['sm', 'md', 'lg'] as const;
export type ButtonSize = (typeof BUTTON_SIZES)[number];
export const BUTTON_TYPES = ['button', 'submit', 'reset'] as const;
export type ButtonType = (typeof BUTTON_TYPES)[number];

function readEnum<T extends string>(raw: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(raw as T) ? (raw as T) : fallback;
}

function writeEnum<T extends string>(
  element: HTMLElement,
  name: string,
  allowed: readonly T[],
  value: T | null | undefined,
  fallback: T,
) {
  const next = allowed.includes(value as T) ? (value as T) : fallback;
  if (next === fallback) element.removeAttribute(name);
  else element.setAttribute(name, next);
}

declare global {
  interface HTMLElementTagNameMap {
    'prism-button': PrismButton;
  }
}

/** Registers `<prism-button>`. Idempotent. */
export function definePrismButton(): void {
  if (!customElements.get('prism-button')) customElements.define('prism-button', PrismButton);
}
