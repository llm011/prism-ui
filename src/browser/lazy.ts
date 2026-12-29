/**
 * Prism UI lazy browser entry: load a component only when it is used.
 *
 * A static `import { mountSelect } from './browser/select.js'` in a plain
 * module script pulls the component AND the shared React/Base UI runtime on
 * page load, even on pages that never open a select. This entry defers that
 * work: nothing is fetched until the host asks for a component (or an element
 * matching an opt-in attribute appears).
 *
 *   import { definePrismLazy } from './prism/browser/lazy.js';
 *   const prism = definePrismLazy({ baseUrl: './prism/browser/' });
 *   const unmount = await prism.mount('select', host, { items, onValueChange });
 *
 * Each `mount(name, ...)` resolves `baseUrl + name + '.js'` and calls its
 * `mount<Name>` export — the exact function the static import would give you,
 * so behaviour, theme and accessibility are identical. Repeated calls reuse one
 * pending module promise per component name.
 *
 * `enhance(element)` upgrades a native `<select>` in place (the classic
 * progressive-enhancement path for server-rendered forms): the original stays
 * in the DOM as the single source of truth (value / options / change event),
 * hidden behind the Prism control; on any failure the native element is left
 * untouched.
 *
 * `observe(container)` watches a subtree for `[data-prism-select]` etc. so
 * templates that rewrite their HTML keep getting enhanced.
 *
 * This file stays tiny on purpose: it only contains the loader and the
 * registry, never a component. The component modules it imports are the
 * regular flat `dist/browser/<name>.js` entries (which share the runtime
 * chunk), so a page that loads two components from here shares one runtime.
 */

/** Component name → the export its `browser/<name>.js` module provides. */
export const MOUNT_EXPORTS = {
  accordion: 'mountAccordion',
  alert: 'mountAlert',
  'alert-dialog': 'mountAlertDialog',
  avatar: 'mountAvatar',
  badge: 'mountBadge',
  button: 'mountButton',
  card: 'mountCard',
  checkbox: 'mountCheckbox',
  dialog: 'mountDialog',
  drawer: 'mountDrawer',
  'dropdown-menu': 'mountDropdownMenu',
  input: 'mountInput',
  kbd: 'mountKbd',
  pagination: 'mountPagination',
  panel: 'mountPanel',
  popover: 'mountPopover',
  'preview-card': 'mountPreviewCard',
  progress: 'mountProgress',
  'radio-group': 'mountRadioGroup',
  select: 'mountSelect',
  separator: 'mountSeparator',
  'scroll-area': 'mountScrollArea',
  slider: 'mountSlider',
  spinner: 'mountSpinner',
  switch: 'mountSwitch',
  table: 'mountTable',
  tabs: 'mountTabs',
  'text-field': 'mountTextField',
  textarea: 'mountTextarea',
  toast: 'mountToast',
  toggle: 'mountToggle',
  'toggle-group': 'mountToggleGroup',
  tooltip: 'mountTooltip',
} as const;

export type PrismComponentName = keyof typeof MOUNT_EXPORTS;

/** `data-prism-<attribute>` value (kebab-case) → component name. */
export const DATA_ATTRIBUTES: Record<string, PrismComponentName> = {
  'data-prism-checkbox': 'checkbox',
  'data-prism-input': 'input',
  'data-prism-select': 'select',
  'data-prism-switch': 'switch',
  'data-prism-text-field': 'text-field',
  'data-prism-textarea': 'textarea',
};

export interface LazyOptions {
  /**
   * URL prefix the component modules live under, with a trailing slash.
   * Defaults to the directory this module was loaded from (resolved relative
   * to `import.meta.url`), so copying `dist/browser/` flat and importing this
   * file from anywhere in it works without configuration.
   */
  baseUrl?: string;
}

type MountFn = (container: HTMLElement, options: Record<string, unknown>) => unknown | (() => void);

/** An element that owns a mounted Prism component, with the handles to drive it. */
export interface LazyHandle {
  /** Remove the mounted Prism control (and its React root). */
  dispose: () => void;
  /** Push a new native value/checked/enabled state into the control. */
  sync: () => void;
}

export interface PrismLazy {
  /** Load (once) and mount a component into `container`. Returns its unmount. */
  mount: (name: PrismComponentName, container: HTMLElement, options?: Record<string, unknown>) => Promise<() => void>;
  /**
   * Upgrade a native `<select>` in place. Idempotent; returns the handle, or
   * null when the element cannot be enhanced (no options / already enhanced /
   * module failed to load — the native element is restored, never left broken).
   */
  enhance: (el: HTMLSelectElement) => LazyHandle | null;
  /** Enhance every matching element in `root` now (and watch for new ones). */
  observe: (root: ParentNode) => () => void;
  /** The pending module promise for a component (or undefined before any use). */
  load: (name: PrismComponentName) => Promise<Record<string, unknown>>;
}

/** Marks an enhanced element so a second call is a no-op. */
type Enhanced = HTMLSelectElement & { __prismLazy?: LazyHandle };

const resolvedBase = (override: string | undefined, selfUrl: string): string => {
  if (override) return override.endsWith('/') ? override : `${override}/`;
  // import.meta.url is the lazy module itself; components live beside it.
  return new URL('./', selfUrl).href;
};

export function definePrismLazy(options: LazyOptions = {}): PrismLazy {
  // `import.meta.url` is this module's own URL; resolving against it keeps the
  // default base correct when the host serves the files from a subpath.
  const baseUrl = resolvedBase(options.baseUrl, import.meta.url);
  const modules = new Map<PrismComponentName, Promise<Record<string, unknown>>>();

  const load = (name: PrismComponentName): Promise<Record<string, unknown>> => {
    const existing = modules.get(name);
    if (existing) return existing;
    const exportName = MOUNT_EXPORTS[name];
    if (!exportName) return Promise.reject(new Error(`Unknown Prism component: ${String(name)}`));
    const pending = import(`${baseUrl}${name}.js`).then((mod) => {
      const record = mod as Record<string, unknown>;
      if (typeof record[exportName] !== 'function') {
        throw new Error(`Prism module ${name}.js is missing ${exportName}`);
      }
      return record;
    });
    modules.set(name, pending);
    // A failed load must be retryable: drop the cached rejection on the next call.
    pending.catch(() => {
      if (modules.get(name) === pending) modules.delete(name);
    });
    return pending;
  };

  const mount = async (
    name: PrismComponentName,
    container: HTMLElement,
    mountOptions: Record<string, unknown> = {},
  ): Promise<() => void> => {
    const mod = await load(name);
    const fn = mod[MOUNT_EXPORTS[name]] as MountFn;
    const result = fn(container, mountOptions);
    return typeof result === 'function' ? (result as () => void) : () => {};
  };

  const enhance = (el: HTMLSelectElement): LazyHandle | null => {
    if (!el || el.tagName !== 'SELECT') return null;
    const marked = el as Enhanced;
    if (marked.__prismLazy) return marked.__prismLazy;

    const readItems = () => Array.from(el.options).map((option) => ({
      value: option.value,
      label: (option.textContent || option.value).trim(),
      disabled: option.disabled,
    }));

    let host: HTMLElement | null = null;
    let dispose: (() => void) | null = null;
    let failed = false;
    let disposed = false;
    const state = { value: el.value };
    // The mount handle (mountSelect exposes `update()`); kept so a value change
    // can go straight to the controlled React select instead of remounting it.
    let pushValue: ((value: string) => void) | null = null;

    const teardown = () => {
      disposed = true;
      if (dispose) {
        try { dispose(); } catch { /* root may already be gone */ }
        dispose = null;
      }
      if (host?.parentNode) host.parentNode.removeChild(host);
      host = null;
      pushValue = null;
      el.hidden = false;
      // Drop our `.value` override so the element goes back to the native
      // property (and a later `el.value = x` cannot reach this closed-over
      // mountNow and resurrect the control after dispose).
      try { delete (el as Partial<HTMLSelectElement>).value; } catch { /* not configurable: ignore */ }
      delete marked.__prismLazy;
    };

    let mountedKey = '';
    // Native prototype setter/getter captured before we override `.value`, so
    // our own writes never re-enter the overridden setter.
    const nativeValue = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');

    const applyValue = (value: string | null | undefined) => {
      const next = value == null ? '' : String(value);
      state.value = next;
      // Write the native value directly (never through our overridden setter,
      // which would call mountNow() and remount the React root — dropping focus
      // right after a selection). Push the same value into the controlled
      // select through its update() when available.
      try { nativeValue?.set?.call(el, next); } catch { /* detached option list */ }
      pushValue?.(next);
      // Real browsers fire `change` on a native select; simulate it so inline
      // `onchange="..."` on the original element keeps working.
      if (typeof el.onchange === 'function') el.onchange.call(el, { type: 'change', target: el } as unknown as Event);
      else el.dispatchEvent(new Event('change', { bubbles: true }));
    };

    const mountNow = () => {
      if (failed || disposed || !el.isConnected) return;
      const items = readItems();
      if (!items.length) {
        // Nothing to show: put the native control back instead of an empty skin.
        if (dispose || host) {
          dispose?.();
          dispose = null;
          host?.remove();
          host = null;
          el.hidden = false;
        }
        return;
      }
      // `disabled` and `items` decide the DOM; `value` is a controlled prop
      // that the mounted select already owns, so it is not part of the key.
      // (Including it made every user selection look like a new mount and
      // remounted the control, losing focus.)
      const key = `${JSON.stringify(items)}\u0002${el.disabled ? 1 : 0}`;
      if (key === mountedKey && dispose) return;
      dispose?.();
      dispose = null;
      if (!host) {
        host = document.createElement('span');
        host.className = 'prism-select-host';
        el.parentNode?.insertBefore(host, el.nextSibling);
      }
      mountedKey = key;
      void load('select')
        .then((mod) => {
          if (!el.isConnected) return;
          const fn = mod.mountSelect as MountFn;
          const handle = fn(host as HTMLElement, {
            items,
            value: state.value,
            name: el.name || undefined,
            disabled: el.disabled,
            placeholder: el.getAttribute('title') || undefined,
            onValueChange: applyValue,
          }) as unknown as { (): void; update?: (next: { value?: string }) => void };
          dispose = () => {
            if (typeof handle === 'function') handle();
          };
          pushValue = (value) => {
            if (typeof handle?.update === 'function') handle.update({ value });
          };
          el.hidden = true; // hide the native control only once the skin is mounted
        })
        .catch(() => {
          failed = true;
          teardown();
        });
    };

    // `el.value = x` from the host must reach the controlled React select.
    try {
      const proto = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
      Object.defineProperty(el, 'value', {
        configurable: true,
        get() { return proto?.get?.call(this) ?? ''; },
        set(next: string) {
          const value = next == null ? '' : String(next);
          state.value = value;
          proto?.set?.call(this, value);
          // Host-initiated writes push into the mounted select without a
          // remount when its handle supports update(); otherwise fall back to
          // mountNow (the mount is keyed on items + disabled only).
          if (pushValue) pushValue(value);
          else mountNow();
        },
      });
    } catch {
      // An exotic environment that forbids redefining .value: the controlled
      // sync still works through onValueChange; the host just cannot push.
    }

    let observer: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(() => mountNow());
      observer.observe(el, { childList: true, subtree: true, characterData: true });
    }

    const handle: LazyHandle = {
      dispose: () => {
        observer?.disconnect();
        teardown();
      },
      sync: () => {
        state.value = el.value;
        mountNow();
      },
    };
    marked.__prismLazy = handle;
    mountNow();
    return handle;
  };

  const enhanceAll = (root: ParentNode) => {
    root.querySelectorAll('select[data-prism-select]').forEach((node) => {
      enhance(node as HTMLSelectElement);
    });
  };

  const observe = (root: ParentNode) => {
    enhanceAll(root);
    const element = (root as Node).nodeType === 1 ? (root as Element) : null;
    if (!element || typeof MutationObserver === 'undefined') return () => {};
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (node.nodeType !== 1) return;
          const el = node as Element;
          if (el.matches?.('select[data-prism-select]')) enhance(el as HTMLSelectElement);
          enhanceAll(el);
        });
      }
    });
    observer.observe(element, { childList: true, subtree: true });
    return () => observer.disconnect();
  };

  return { mount, enhance, observe, load };
}

export default definePrismLazy;
