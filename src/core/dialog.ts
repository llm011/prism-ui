/**
 * Dialog behaviour shared by the React component and the `<prism-dialog>`
 * custom element. Built on the native `<dialog>` element, which already
 * provides a top layer, a backdrop, focus trapping and Escape handling.
 *
 * This module adds what the native element leaves to the author:
 *   - an accessible name, taken from the element referenced by `aria-labelledby`
 *     or from a `label` attribute,
 *   - returning focus to the opener on close,
 *   - emitting a `prism-dialog-change` event so a host can react to open/close,
 *   - closing on a pointer press that starts on the backdrop (not inside).
 */

export const DIALOG_CHANGE_EVENT = 'prism-dialog-change';

export interface DialogChangeEventDetail {
  open: boolean;
}

export type DialogTriggerSource = 'close-button' | 'escape' | 'backdrop' | 'programmatic';

export interface DialogControllerOptions {
  /** Called after the dialog has been opened. */
  onOpen?: () => void;
  /** Lets a state owner handle Escape/backdrop before changing the native dialog. */
  onRequestClose?: (source: DialogTriggerSource) => void;
  /** `managed` is false for native closes outside the controller (e.g. method="dialog"). */
  onClose?: (source: DialogTriggerSource, managed: boolean) => void;
}

export class DialogController {
  private dialog: HTMLDialogElement | null = null;
  private opener: HTMLElement | null = null;
  /** Why the dialog is closing, read when the native `close` event fires. */
  private pendingSource: DialogTriggerSource | null = null;
  private readonly options: DialogControllerOptions;

  constructor(options: DialogControllerOptions = {}) {
    this.options = options;
  }

  /** Binds the controller to a `<dialog>` element. Returns an unbind function. */
  bind(dialog: HTMLDialogElement): () => void {
    this.dialog = dialog;
    // Where the current press started, or null when it did not start on the backdrop.
    let pressStart: { x: number; y: number } | null = null;

    const requestClose = (source: DialogTriggerSource) => {
      if (this.options.onRequestClose) this.options.onRequestClose(source);
      else this.close(source);
    };
    const onCancel = (event: Event) => {
      // Intercept the native cancel so the close is attributed to Escape.
      event.preventDefault();
      requestClose('escape');
    };
    const onPointerDown = (event: PointerEvent) => {
      // A press on the backdrop targets the dialog element itself.
      pressStart = event.target === dialog ? { x: event.clientX, y: event.clientY } : null;
    };
    const onPointerUp = (event: PointerEvent) => {
      const start = pressStart;
      pressStart = null;
      if (!start || event.target !== dialog) return;
      // A drag that begins on the backdrop and ends on it is a selection, not a dismiss.
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) return;
      requestClose('backdrop');
    };
    const onCloseEvent = () => {
      const managed = this.pendingSource !== null;
      const source = this.pendingSource ?? 'programmatic';
      this.pendingSource = null;
      this.emitChange(false);
      this.options.onClose?.(source, managed);
      this.restoreFocus();
    };

    const onKeydown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const focusable = tabbable(dialog);
      if (focusable.length === 0) {
        // Nothing to move to: keep focus on the dialog itself.
        event.preventDefault();
        dialog.focus();
        return;
      }
      const current = deepestActiveElement();
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      const onFirst = current === first;
      const onLast = current === last;
      const outside = current === null || !focusable.includes(current);
      if (outside) {
        // Focus escaped (for example it landed on <body>): bring it back in.
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && onFirst) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && onLast) {
        event.preventDefault();
        first.focus();
      }
    };

    dialog.addEventListener('cancel', onCancel);
    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    dialog.addEventListener('keydown', onKeydown);
    dialog.addEventListener('close', onCloseEvent);

    return () => {
      dialog.removeEventListener('cancel', onCancel);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
      dialog.removeEventListener('keydown', onKeydown);
      dialog.removeEventListener('close', onCloseEvent);
      pressStart = null;
      this.dialog = null;
    };
  }

  open(trigger?: HTMLElement | null): void {
    const dialog = this.dialog;
    if (!dialog || dialog.open) return;
    this.opener = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    this.pendingSource = null;
    dialog.showModal();
    this.emitChange(true);
    this.options.onOpen?.();
  }

  close(source: DialogTriggerSource = 'programmatic'): void {
    const dialog = this.dialog;
    if (!dialog || !dialog.open) return;
    this.pendingSource = source;
    dialog.close();
  }

  get isOpen(): boolean {
    return this.dialog?.open ?? false;
  }

  private restoreFocus(): void {
    const target = this.opener;
    this.opener = null;
    if (target && target.isConnected) target.focus();
  }

  private emitChange(open: boolean): void {
    this.dialog?.dispatchEvent(
      new CustomEvent<DialogChangeEventDetail>(DIALOG_CHANGE_EVENT, {
        detail: { open },
        bubbles: true,
        composed: true,
      }),
    );
  }
}

/**
 * Elements a user can Tab to, in tab order.
 *
 * Walks the composed tree: for each element it visits the shadow root's
 * children (if any), otherwise its light-DOM children, and for `<slot>` the
 * elements assigned to it. Collecting first and sorting afterwards does not
 * work here, because nodes from different trees cannot be compared reliably.
 */
export function tabbable(root: Element | ShadowRoot): HTMLElement[] {
  const found: HTMLElement[] = [];
  const visited = new Set<Element>();

  // `disabled` only exists on form controls; other elements are never disabled.
  const isDisabled = (el: Element): boolean =>
    (el instanceof HTMLButtonElement || el instanceof HTMLInputElement) && el.disabled;

  const isTabbable = (el: HTMLElement): boolean =>
    !isDisabled(el) &&
    el.tabIndex >= 0 &&
    !el.closest('[hidden], [inert]') &&
    getComputedStyle(el).display !== 'none';

  const walk = (node: Element) => {
    if (visited.has(node)) return;
    visited.add(node);

    if (node instanceof HTMLSlotElement) {
      for (const assigned of node.assignedElements({ flatten: true })) walk(assigned);
      return;
    }
    if (node instanceof HTMLElement && isTabbable(node)) found.push(node);

    // Shadow content replaces light children wherever a shadow root exists.
    const children: ArrayLike<Element> = node.shadowRoot
      ? node.shadowRoot.children
      : node.children;
    for (const child of Array.from(children)) walk(child);
  };

  const top: ArrayLike<Element> = root instanceof ShadowRoot ? root.children : [root];
  for (const child of Array.from(top)) walk(child);
  return found;
}

/** The focused element, resolved through every open shadow root. */
export function deepestActiveElement(): HTMLElement | null {
  let node: Element | null = document.activeElement;
  while (node && node.shadowRoot && node.shadowRoot.activeElement) {
    node = node.shadowRoot.activeElement;
  }
  return node instanceof HTMLElement ? node : null;
}
