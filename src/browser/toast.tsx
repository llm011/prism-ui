import { createRoot } from 'react-dom/client';
import { useEffect, type ReactNode } from 'react';
import {
  ToastProvider,
  useToast,
  type ToastFn,
  type ToastOptions,
  type ToastPosition,
  type ToastProviderProps,
} from '../kit/toast.js';
import { I18nProvider, type PartialPrismMessages, type PrismLocale } from '../kit/i18n.js';

export interface BrowserToastOptions extends Omit<ToastProviderProps, 'children'> {
  /** Initial toasts to display immediately after mounting. */
  initialToasts?: ToastOptions[];
  /** Called with the mounted imperative toast controller once ready. */
  onReady?: (api: ToastFn) => void;
  /** Optional locale override for toast labels and ARIA strings. */
  locale?: PrismLocale;
  /** Optional partial message overrides for toast labels and ARIA strings. */
  messages?: PartialPrismMessages;
}

export type BrowserToastHandle = (() => void) & {
  toast: ToastFn;
  dismiss: (id: string) => void;
  dismissAll: () => void;
};

type PendingAction =
  | { type: 'add'; input: ToastOptions; id: string }
  | { type: 'dismiss'; id: string }
  | { type: 'dismissAll' };

let pendingIdCounter = 1;

function ToastBootstrap({
  initialToasts,
  onReady,
}: {
  initialToasts?: ToastOptions[];
  onReady?: (api: ToastFn) => void;
}) {
  const { toast } = useToast();
  useEffect(() => {
    if (initialToasts?.length) {
      for (const item of initialToasts) toast(item);
    }
    onReady?.(toast);
    // Intentionally run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

function toToastOptions(input: ToastOptions | ReactNode): ToastOptions {
  if (
    input &&
    typeof input === 'object' &&
    ('title' in input ||
      'description' in input ||
      'variant' in input ||
      'duration' in input ||
      'action' in input ||
      'id' in input ||
      'closeLabel' in input)
  ) {
    return input as ToastOptions;
  }
  return { title: input as ReactNode };
}

/** Mount a Prism ToastProvider viewport into an application-owned container. */
export function mountToast(container: HTMLElement, options: BrowserToastOptions = {}): BrowserToastHandle {
  const root = createRoot(container);
  let api: ToastFn | null = null;
  let disposed = false;
  const pending: PendingAction[] = [];

  const enqueue = (input: ToastOptions | ReactNode): string => {
    if (disposed) return '';
    if (api) return api(input);
    const normalized = toToastOptions(input);
    const id = normalized.id ?? `prism-toast-pending-${pendingIdCounter++}`;
    pending.push({ type: 'add', input: { ...normalized, id }, id });
    return id;
  };

  const dismiss = (id: string) => {
    if (disposed) return;
    if (api) {
      api.dismiss(id);
      return;
    }
    pending.push({ type: 'dismiss', id });
  };

  const dismissAll = () => {
    if (disposed) return;
    if (api) {
      api.dismissAll();
      return;
    }
    pending.length = 0;
    pending.push({ type: 'dismissAll' });
  };

  const handleReady = (ready: ToastFn) => {
    if (disposed) return;
    api = ready;
    while (pending.length > 0) {
      const action = pending.shift()!;
      if (action.type === 'add') api(action.input);
      else if (action.type === 'dismiss') api.dismiss(action.id);
      else api.dismissAll();
    }
    options.onReady?.(ready);
  };

  const tree = (
    <ToastProvider
      maxToasts={options.maxToasts}
      defaultDuration={options.defaultDuration}
      position={options.position as ToastPosition | undefined}
      ariaLabel={options.ariaLabel}
      className={options.className}
      registerGlobal={options.registerGlobal}
    >
      <ToastBootstrap initialToasts={options.initialToasts} onReady={handleReady} />
    </ToastProvider>
  );
  root.render(
    options.locale != null || options.messages != null
      ? <I18nProvider locale={options.locale} messages={options.messages}>{tree}</I18nProvider>
      : tree,
  );

  const unmount = (() => {
    disposed = true;
    pending.length = 0;
    api = null;
    root.unmount();
  }) as BrowserToastHandle;

  unmount.toast = Object.assign(
    (input: ToastOptions | ReactNode) => enqueue(input),
    {
      info: (title: ReactNode, opts?: Omit<ToastOptions, 'title' | 'variant'>) =>
        enqueue({ ...opts, title, variant: 'info' }),
      success: (title: ReactNode, opts?: Omit<ToastOptions, 'title' | 'variant'>) =>
        enqueue({ ...opts, title, variant: 'success' }),
      warning: (title: ReactNode, opts?: Omit<ToastOptions, 'title' | 'variant'>) =>
        enqueue({ ...opts, title, variant: 'warning' }),
      danger: (title: ReactNode, opts?: Omit<ToastOptions, 'title' | 'variant'>) =>
        enqueue({ ...opts, title, variant: 'danger' }),
      error: (title: ReactNode, opts?: Omit<ToastOptions, 'title' | 'variant'>) =>
        enqueue({ ...opts, title, variant: 'danger' }),
      dismiss,
      dismissAll,
    },
  ) as ToastFn;
  unmount.dismiss = dismiss;
  unmount.dismissAll = dismissAll;

  return unmount;
}
