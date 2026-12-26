import { DialogController, type DialogTriggerSource } from '../core/dialog.js';
import { applyComponentStyles } from '../core/styles.js';

/**
 * LEGACY DRAFT (frozen): kept for backward compatibility, not built on Base UI.
 * Prefer `/react/*` or `/browser/*` (see `src/browser/custom-elements.ts` for the
 * Shadow-DOM-free `prism-x-*` tags).
 *
 * `<prism-dialog>` — a framework-agnostic modal dialog.
 *
 * A customized `<dialog>` cannot subclass `HTMLDialogElement` (the platform
 * forbids it), so this element hosts a native `<dialog>` in its shadow root.
 * The native element still provides the top layer, the backdrop and Escape;
 * `DialogController` adds focus containment, focus return and change events.
 *
 * Attributes:
 *   open        boolean attribute; reflects and controls visibility
 *   label       accessible name (use this or a `labelledby` reference)
 *   labelledby  id of an element that names the dialog
 *
 * Slots:
 *   (default)   body content
 *   title       heading shown in the header
 *   description supporting text under the title
 *   footer      right-aligned actions
 *
 * Events (composed, bubbling):
 *   prism-dialog-change  detail: { open: boolean }
 *   prism-dialog-close   detail: { source: 'close-button' | 'escape' | 'backdrop' | 'programmatic' }
 *
 * Any element with `data-prism-dialog-trigger` inside the same document opens
 * the dialog when activated.
 */
export class PrismDialog extends HTMLElement {
  static observedAttributes = ['open', 'label', 'labelledby'];

  private static instance = 0;

  private controller: DialogController | null = null;
  private unbind: (() => void) | null = null;
  private dialog: HTMLDialogElement | null = null;
  private readonly titleId = `prism-dialog-title-${++PrismDialog.instance}`;
  private readonly descId = `prism-dialog-desc-${PrismDialog.instance}`;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    if (this.dialog) return;
    const root = this.shadowRoot!;
    applyComponentStyles(root);
    root.innerHTML = `
      <dialog class="prism-dialog prism-root" aria-labelledby="${this.titleId}" tabindex="-1">
        <div class="prism-dialog__panel prism-edge">
          <header class="prism-dialog__header">
            <div>
              <h2 class="prism-dialog__title" id="${this.titleId}"><slot name="title"></slot></h2>
              <p class="prism-dialog__description" id="${this.descId}"><slot name="description"></slot></p>
            </div>
            <button part="close" class="prism-button" data-size="sm" aria-label="Close" type="button">&times;</button>
          </header>
          <div class="prism-dialog__body"><slot></slot></div>
          <footer class="prism-dialog__footer"><slot name="footer"></slot></footer>
        </div>
      </dialog>
    `;
    const dialog = root.querySelector('dialog');
    if (!dialog) return;
    this.dialog = dialog;
    this.controller = new DialogController({
      onClose: (source) => this.handleClose(source),
    });
    this.unbind = this.controller.bind(dialog);
    root.querySelector('[part="close"]')!.addEventListener('click', () => this.controller?.close('close-button'));
    this.syncAccessibility();
    // An `open` attribute present at connection time opens the dialog now.
    this.syncOpen();
  }

  disconnectedCallback() {
    this.unbind?.();
    this.unbind = null;
    this.controller = null;
    this.dialog = null;
  }

  attributeChangedCallback(name: string) {
    if (name === 'open') this.syncOpen();
    else this.syncAccessibility();
  }

  private syncOpen() {
    const controller = this.controller;
    if (!controller) return;
    if (this.open && !controller.isOpen) controller.open();
    else if (!this.open && controller.isOpen) controller.close('programmatic');
  }

  private syncAccessibility() {
    const dialog = this.dialog;
    if (!dialog) return;
    const labelledby = this.getAttribute('labelledby');
    if (labelledby) {
      dialog.setAttribute('aria-labelledby', labelledby);
      dialog.removeAttribute('aria-label');
    } else if (this.label) {
      dialog.setAttribute('aria-label', this.label);
      dialog.removeAttribute('aria-labelledby');
    } else {
      dialog.setAttribute('aria-labelledby', this.titleId);
      dialog.removeAttribute('aria-label');
    }
    const hasDescription = this.hasSlotted('description');
    if (hasDescription) dialog.setAttribute('aria-describedby', this.descId);
    else dialog.removeAttribute('aria-describedby');
  }

  private hasSlotted(name: string): boolean {
    return this.querySelector(`[slot="${name}"]`) !== null;
  }

  private handleClose(source: DialogTriggerSource) {
    // Reflect the native close back onto the attribute without re-entering.
    if (this.hasAttribute('open')) this.removeAttribute('open');
    this.dispatchEvent(
      new CustomEvent('prism-dialog-close', { detail: { source }, bubbles: true, composed: true }),
    );
  }

  /** Opens the dialog. `trigger` receives focus when the dialog closes. */
  show(trigger?: HTMLElement | null): void {
    this.setAttribute('open', '');
    this.controller?.open(trigger ?? null);
  }

  /** Closes the dialog. */
  hide(source: DialogTriggerSource = 'programmatic'): void {
    this.controller?.close(source);
  }

  get open(): boolean {
    return this.hasAttribute('open');
  }
  set open(value: boolean) {
    this.toggleAttribute('open', Boolean(value));
  }

  get label(): string {
    return this.getAttribute('label') ?? '';
  }
  set label(value: string) {
    this.setAttribute('label', value);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'prism-dialog': PrismDialog;
  }
}

/** Registers `<prism-dialog>`. Idempotent. */
export function definePrismDialog(): void {
  if (!customElements.get('prism-dialog')) customElements.define('prism-dialog', PrismDialog);
}

export type { DialogTriggerSource } from '../core/dialog.js';
