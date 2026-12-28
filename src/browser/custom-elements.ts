/**
 * Prism UI "light tag shell": custom elements without Shadow DOM.
 *
 * Each tag renders into its own light DOM by calling the same `mount*`
 * function exported from `./<name>.js`, so the global `styles.css` applies
 * directly and portaled popups keep their theme. These tags are additive: the
 * legacy `<prism-button>` / `<prism-dialog>` draft elements in `src/elements/`
 * are frozen and use a different name space, so nothing collides.
 *
 * Tag scheme: `prism-x-<component>` (see `TAG_NAMES` below).
 *
 * Attributes observed per tag are declared in `static observedAttributes`.
 * When an observed attribute changes on a connected element, the shell
 * unmounts and remounts the React tree with the new options (scheduled on a
 * microtask so it never runs inside the mount call stack). Value changes are
 * exposed both as JS properties (`el.onValueChange = ...`) and as bubbling
 * `prism-change` CustomEvents (`event.detail` carries `{ value }`).
 */
import { mountAlertDialog } from './alert-dialog.js';
import { mountPanel } from './panel.js';
import { mountPopover } from './popover.js';
import { mountPreviewCard } from './preview-card.js';
import { mountRadioGroup } from './radio-group.js';
import { mountSelect, type BrowserSelectItem } from './select.js';
import { mountSlider } from './slider.js';
import { mountTabs, type BrowserTabItem } from './tabs.js';
import { mountToggle } from './toggle.js';
import { mountToggleGroup } from './toggle-group.js';

type Unmount = () => void;

interface ChangeDetail<T> {
  value: T;
}

/** Shared lifecycle for the light-DOM tag shell. */
abstract class PrismMountElement extends HTMLElement {
  #unmount: Unmount | null = null;
  #pending = false;
  #remountNeeded = false;

  connectedCallback(): void {
    this.#scheduleSync(false);
  }

  disconnectedCallback(): void {
    // Defer cleanup to a microtask: React 19 must not unmount synchronously
    // inside a render stack, and DOM moves may reconnect before it runs.
    this.#scheduleSync(false);
  }

  attributeChangedCallback(): void {
    if (!this.#unmount && !this.isConnected) return;
    this.#scheduleSync(true);
  }

  #scheduleSync(remount: boolean): void {
    this.#remountNeeded = this.#remountNeeded || remount;
    if (this.#pending) return;
    this.#pending = true;
    queueMicrotask(() => {
      this.#pending = false;
      const shouldRemount = this.#remountNeeded;
      this.#remountNeeded = false;
      if (!this.isConnected) {
        this.#unmount?.();
        this.#unmount = null;
        return;
      }
      if (!this.#unmount || shouldRemount) {
        this.#unmount?.();
        this.#unmount = null;
        this.#mount();
      }
    });
  }

  #mount(): void {
    this.#unmount = this.render(this);
  }

  protected abstract render(element: HTMLElement): Unmount;

  /** Dispatch a bubbling custom event and invoke an optional JS-property handler. */
  protected emit<T>(name: string, value: T, handler?: ((value: T) => void) | undefined): void {
    handler?.(value);
    this.dispatchEvent(new CustomEvent<ChangeDetail<T>>(name, { detail: { value }, bubbles: true, composed: true }));
  }

  protected attr(name: string): string | null {
    return this.getAttribute(name);
  }

  protected bool(name: string): boolean {
    return this.hasAttribute(name) && this.getAttribute(name) !== 'false';
  }
}

const jsonList = <T,>(raw: string | null): T[] => {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed as T[] : [];
  } catch {
    return [];
  }
};

class PrismSelectElement extends PrismMountElement {
  static observedAttributes = ['items', 'label', 'placeholder', 'value', 'default-value', 'name', 'disabled'];
  onValueChange?: (value: string | null) => void;

  protected render(): Unmount {
    return mountSelect(this, {
      items: jsonList<BrowserSelectItem>(this.attr('items')),
      label: this.attr('label') ?? undefined,
      placeholder: this.attr('placeholder') ?? undefined,
      value: this.attr('value') ?? undefined,
      defaultValue: this.attr('default-value') ?? undefined,
      name: this.attr('name') ?? undefined,
      disabled: this.bool('disabled'),
      onValueChange: (value) => this.emit('prism-change', value, this.onValueChange),
    });
  }
}

class PrismTabsElement extends PrismMountElement {
  static observedAttributes = ['items', 'value', 'default-value', 'aria-label'];
  onValueChange?: (value: string) => void;

  protected render(): Unmount {
    return mountTabs(this, {
      items: jsonList<BrowserTabItem>(this.attr('items')),
      value: this.attr('value') ?? undefined,
      defaultValue: this.attr('default-value') ?? undefined,
      ariaLabel: this.attr('aria-label') ?? undefined,
      onValueChange: (value) => this.emit('prism-change', value, this.onValueChange),
    });
  }
}

class PrismPopoverElement extends PrismMountElement {
  static observedAttributes = ['trigger', 'title', 'description', 'body', 'close-label', 'side', 'align'];
  onOpenChange?: (open: boolean) => void;

  protected render(): Unmount {
    return mountPopover(this, {
      trigger: this.attr('trigger') ?? 'Open',
      title: this.attr('title') ?? undefined,
      description: this.attr('description') ?? undefined,
      body: this.attr('body') ?? undefined,
      closeLabel: this.attr('close-label') ?? undefined,
      side: (this.attr('side') as 'top' | 'bottom' | 'left' | 'right' | null) ?? undefined,
      align: (this.attr('align') as 'start' | 'center' | 'end' | null) ?? undefined,
      onOpenChange: (open) => this.emit('prism-open-change', open, this.onOpenChange),
    });
  }
}

class PrismAlertDialogElement extends PrismMountElement {
  static observedAttributes = ['trigger', 'title', 'description', 'body', 'confirm-label', 'cancel-label', 'tone'];
  onConfirm?: () => void;
  onOpenChange?: (open: boolean) => void;

  protected render(): Unmount {
    return mountAlertDialog(this, {
      trigger: this.attr('trigger') ?? 'Open',
      title: this.attr('title') ?? '',
      description: this.attr('description') ?? undefined,
      body: this.attr('body') ?? undefined,
      confirmLabel: this.attr('confirm-label') ?? undefined,
      cancelLabel: this.attr('cancel-label') ?? undefined,
      tone: (this.attr('tone') as 'default' | 'danger' | null) ?? undefined,
      onConfirm: () => this.onConfirm?.(),
      onOpenChange: (open) => this.emit('prism-open-change', open, this.onOpenChange),
    });
  }
}

class PrismPanelElement extends PrismMountElement {
  static observedAttributes = ['title', 'description', 'actions', 'body', 'footer', 'variant', 'size', 'interactive', 'edge'];

  protected render(): Unmount {
    const edge = this.attr('edge');
    return mountPanel(this, {
      title: this.attr('title') ?? undefined,
      description: this.attr('description') ?? undefined,
      actions: this.attr('actions') ?? undefined,
      body: this.attr('body') ?? undefined,
      footer: this.attr('footer') ?? undefined,
      variant: (this.attr('variant') as 'default' | 'accent' | 'inset' | null) ?? undefined,
      size: (this.attr('size') as 'sm' | 'md' | 'lg' | null) ?? undefined,
      interactive: this.bool('interactive'),
      // Edge stays unset unless the attribute is present, so an inset panel
      // keeps its edge-free default; omit or "true" turns it on, "false" off.
      edge: edge == null ? undefined : edge !== 'false',
    });
  }
}

class PrismPreviewCardElement extends PrismMountElement {
  static observedAttributes = ['trigger', 'href', 'title', 'description', 'body', 'delay', 'close-delay', 'side', 'align'];

  protected render(): Unmount {
    const delay = this.attr('delay');
    const closeDelay = this.attr('close-delay');
    return mountPreviewCard(this, {
      trigger: this.attr('trigger') ?? 'Preview',
      href: this.attr('href') ?? undefined,
      title: this.attr('title') ?? undefined,
      description: this.attr('description') ?? undefined,
      body: this.attr('body') ?? undefined,
      delay: delay != null ? Number(delay) : undefined,
      closeDelay: closeDelay != null ? Number(closeDelay) : undefined,
      side: (this.attr('side') as 'top' | 'bottom' | 'left' | 'right' | null) ?? undefined,
      align: (this.attr('align') as 'start' | 'center' | 'end' | null) ?? undefined,
    });
  }
}

class PrismRadioGroupElement extends PrismMountElement {
  static observedAttributes = ['items', 'name', 'value', 'default-value', 'disabled', 'aria-label'];
  onValueChange?: (value: string) => void;

  protected render(): Unmount {
    return mountRadioGroup(this, {
      items: jsonList(this.attr('items')),
      name: this.attr('name') ?? undefined,
      value: this.attr('value') ?? undefined,
      defaultValue: this.attr('default-value') ?? undefined,
      disabled: this.bool('disabled'),
      ariaLabel: this.attr('aria-label') ?? undefined,
      onValueChange: (value) => this.emit('prism-change', value, this.onValueChange),
    });
  }
}

class PrismSliderElement extends PrismMountElement {
  static observedAttributes = ['min', 'max', 'step', 'value', 'default-value', 'disabled', 'label', 'aria-label'];
  onValueChange?: (value: number) => void;

  protected render(): Unmount {
    const num = (name: string) => (this.attr(name) != null ? Number(this.attr(name)) : undefined);
    return mountSlider(this, {
      min: num('min'),
      max: num('max'),
      step: num('step'),
      value: num('value'),
      defaultValue: num('default-value'),
      disabled: this.bool('disabled'),
      label: this.attr('label') ?? undefined,
      ariaLabel: this.attr('aria-label') ?? undefined,
      onValueChange: (value) => this.emit('prism-change', value, this.onValueChange),
    });
  }
}

class PrismToggleElement extends PrismMountElement {
  static observedAttributes = ['label', 'pressed', 'default-pressed', 'disabled'];
  onPressedChange?: (pressed: boolean) => void;

  protected render(): Unmount {
    const pressedAttr = this.attr('pressed');
    const defaultPressed = this.attr('default-pressed');
    return mountToggle(this, {
      label: this.attr('label') ?? '',
      pressed: pressedAttr != null ? pressedAttr !== 'false' : undefined,
      defaultPressed: defaultPressed != null ? defaultPressed !== 'false' : undefined,
      disabled: this.bool('disabled'),
      onPressedChange: (pressed) => this.emit('prism-pressed-change', pressed, this.onPressedChange),
    });
  }
}

class PrismToggleGroupElement extends PrismMountElement {
  static observedAttributes = ['items', 'value', 'default-value', 'multiple', 'disabled', 'orientation', 'aria-label'];
  onValueChange?: (value: string[]) => void;

  protected render(): Unmount {
    const value = jsonList<string>(this.attr('value'));
    const defaultValue = jsonList<string>(this.attr('default-value'));
    return mountToggleGroup(this, {
      items: jsonList(this.attr('items')),
      value: value.length ? value : undefined,
      defaultValue: defaultValue.length ? defaultValue : undefined,
      multiple: this.bool('multiple'),
      disabled: this.bool('disabled'),
      orientation: (this.attr('orientation') as 'horizontal' | 'vertical' | null) ?? undefined,
      ariaLabel: this.attr('aria-label') ?? undefined,
      onValueChange: (next) => this.emit('prism-change', next, this.onValueChange),
    });
  }
}

/** Tag name to mount function, the public mapping documented in README/COVERAGE. */
export const TAG_NAMES = {
  'prism-x-select': 'mountSelect',
  'prism-x-tabs': 'mountTabs',
  'prism-x-popover': 'mountPopover',
  'prism-x-alert-dialog': 'mountAlertDialog',
  'prism-x-preview-card': 'mountPreviewCard',
  'prism-x-panel': 'mountPanel',
  'prism-x-radio-group': 'mountRadioGroup',
  'prism-x-slider': 'mountSlider',
  'prism-x-toggle': 'mountToggle',
  'prism-x-toggle-group': 'mountToggleGroup',
} as const;

const registryEntries: Array<[string, CustomElementConstructor]> = [
  ['prism-x-select', PrismSelectElement],
  ['prism-x-tabs', PrismTabsElement],
  ['prism-x-popover', PrismPopoverElement],
  ['prism-x-alert-dialog', PrismAlertDialogElement],
  ['prism-x-preview-card', PrismPreviewCardElement],
  ['prism-x-panel', PrismPanelElement],
  ['prism-x-radio-group', PrismRadioGroupElement],
  ['prism-x-slider', PrismSliderElement],
  ['prism-x-toggle', PrismToggleElement],
  ['prism-x-toggle-group', PrismToggleGroupElement],
];

/** Registers the light-DOM tag shell. Idempotent: already-defined tags are skipped. */
export function definePrismMountElements(): void {
  if (typeof customElements === 'undefined') return;
  for (const [tag, ctor] of registryEntries) {
    if (!customElements.get(tag)) customElements.define(tag, ctor);
  }
}

/** Registers the tags and returns the definition helper, for one-line startup. */
export function mountElements(): typeof definePrismMountElements {
  definePrismMountElements();
  return definePrismMountElements;
}

export type PrismMountTag = keyof typeof TAG_NAMES;
