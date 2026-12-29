import { createRoot } from 'react-dom/client';
import { useEffect } from 'react';
import {
  ToastProvider,
  useToast,
  type ToastFn,
  type ToastOptions,
  type ToastPosition,
  type ToastProviderProps,
} from '../kit/toast.js';

export interface BrowserToastOptions extends Omit<ToastProviderProps, 'children'> {
  /** Initial toasts to display immediately after mounting. */
  initialToasts?: ToastOptions[];
  /** Called with the mounted imperative toast controller once ready. */
  onReady?: (api: ToastFn) => void;
}

export type BrowserToastHandle = (() => void) & {
  toast: ToastFn;
  dismiss: (id: string) => void;
  dismissAll: () => void;
};

function ToastBootstrap({
  initialToasts,
  onReady,
}: {
  initialToasts?: ToastOptions[];
  onReady?: (api: ToastFn) => void;
}) {
  const { toast } = useToast();
  useEffect(() => {
    onReady?.(toast);
    if (initialToasts?.length) {
      for (const item of initialToasts) toast(item);
    }
    // Intentionally run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

/** Mount a Prism ToastProvider viewport into an application-owned container. */
export function mountToast(container: HTMLElement, options: BrowserToastOptions = {}): BrowserToastHandle {
  const root = createRoot(container);
  let api: ToastFn | null = null;

  root.render(
    <ToastProvider
      maxToasts={options.maxToasts}
      defaultDuration={options.defaultDuration}
      position={options.position as ToastPosition | undefined}
      ariaLabel={options.ariaLabel}
      className={options.className}
      registerGlobal={options.registerGlobal}
    >
      <ToastBootstrap
        initialToasts={options.initialToasts}
        onReady={(ready) => {
          api = ready;
          options.onReady?.(ready);
        }}
      />
    </ToastProvider>,
  );

  const unmount = (() => root.unmount()) as BrowserToastHandle;
  unmount.toast = Object.assign(
    (input: ToastOptions | string) => api?.(input) ?? '',
    {
      info: (title: string, opts?: Omit<ToastOptions, 'title' | 'variant'>) => api?.info(title, opts) ?? '',
      success: (title: string, opts?: Omit<ToastOptions, 'title' | 'variant'>) => api?.success(title, opts) ?? '',
      warning: (title: string, opts?: Omit<ToastOptions, 'title' | 'variant'>) => api?.warning(title, opts) ?? '',
      danger: (title: string, opts?: Omit<ToastOptions, 'title' | 'variant'>) => api?.danger(title, opts) ?? '',
      error: (title: string, opts?: Omit<ToastOptions, 'title' | 'variant'>) => api?.error(title, opts) ?? '',
      dismiss: (id: string) => api?.dismiss(id),
      dismissAll: () => api?.dismissAll(),
    },
  ) as ToastFn;
  unmount.dismiss = (id: string) => api?.dismiss(id);
  unmount.dismissAll = () => api?.dismissAll();

  return unmount;
}
