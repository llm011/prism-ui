import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useOptionalTheme } from '../react/theme.js';
import { usePrismMessages } from './i18n.js';

export type ToastVariant = 'default' | 'info' | 'success' | 'warning' | 'danger';
export type ToastPosition =
  | 'bottom-right'
  | 'bottom-left'
  | 'top-right'
  | 'top-left'
  | 'top-center'
  | 'bottom-center';

export interface ToastOptions {
  /** Optional stable id. If omitted, a unique id is generated. */
  id?: string;
  /** Short headline text. */
  title?: ReactNode;
  /** Supporting message body. */
  description?: ReactNode;
  /** Visual and ARIA urgency variant (default `'default'`). `'danger'` uses `aria-live="assertive"`. */
  variant?: ToastVariant;
  /** Auto-dismiss delay in milliseconds. Set `0` or `Infinity` to keep open until dismissed. */
  duration?: number;
  /** Optional action button / link rendered inside the toast. */
  action?: ReactNode;
  /** Accessible label for the close button (defaults to active i18n `toast.dismiss`). */
  closeLabel?: string;
}

export interface ToastRecord extends ToastOptions {
  id: string;
  variant: ToastVariant;
  duration: number;
  createdAt: number;
  /** Monotonic sequence incremented on every enqueue/update so same-ms replacements reset timers. */
  seq: number;
}

export interface ToastContextValue {
  toasts: ToastRecord[];
  toast: ToastFn;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

export interface ToastFn {
  (options: ToastOptions | ReactNode): string;
  info: (title: ReactNode, options?: Omit<ToastOptions, 'title' | 'variant'>) => string;
  success: (title: ReactNode, options?: Omit<ToastOptions, 'title' | 'variant'>) => string;
  warning: (title: ReactNode, options?: Omit<ToastOptions, 'title' | 'variant'>) => string;
  danger: (title: ReactNode, options?: Omit<ToastOptions, 'title' | 'variant'>) => string;
  error: (title: ReactNode, options?: Omit<ToastOptions, 'title' | 'variant'>) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

export interface ToastProviderProps {
  children?: ReactNode;
  /** Maximum number of visible toasts kept concurrently (default `5`). */
  maxToasts?: number;
  /** Default auto-dismiss duration in ms (default `4000`). */
  defaultDuration?: number;
  /** Screen corner / edge where toasts stack (default `'bottom-right'`). */
  position?: ToastPosition;
  /** Accessible label for the viewport region (defaults to active i18n `toast.regionLabel`). */
  ariaLabel?: string;
  /** Additional class names on the toast viewport. */
  className?: string;
  /** Subscribe this provider to the module-level imperative `toast()` helper (default `true`). */
  registerGlobal?: boolean;
}

const DEFAULT_DURATION = 4000;
const DEFAULT_MAX_TOASTS = 5;

let nextToastId = 1;

const normalizeOptions = (input: ToastOptions | ReactNode, defaultDuration: number): ToastRecord => {
  const seq = nextToastId++;
  if (input && typeof input === 'object' && ('title' in input || 'description' in input || 'variant' in input || 'duration' in input || 'action' in input || 'id' in input || 'closeLabel' in input)) {
    const opts = input as ToastOptions;
    return {
      ...opts,
      id: opts.id ?? `prism-toast-${seq}`,
      variant: opts.variant ?? 'default',
      duration: opts.duration ?? defaultDuration,
      createdAt: Date.now(),
      seq,
    };
  }
  return {
    id: `prism-toast-${seq}`,
    title: input as ReactNode,
    variant: 'default',
    duration: defaultDuration,
    createdAt: Date.now(),
    seq,
  };
};

// Lightweight pub/sub bridge so imperative `toast(...)` works outside React trees.
interface GlobalHandler {
  add: (input: ToastOptions | ReactNode) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

const globalHandlers = new Set<GlobalHandler>();

function makeToastFn(
  add: (input: ToastOptions | ReactNode) => string,
  dismiss: (id: string) => void,
  dismissAll: () => void,
): ToastFn {
  const fn = ((input: ToastOptions | ReactNode) => add(input)) as ToastFn;
  fn.info = (title, options) => add({ ...options, title, variant: 'info' });
  fn.success = (title, options) => add({ ...options, title, variant: 'success' });
  fn.warning = (title, options) => add({ ...options, title, variant: 'warning' });
  fn.danger = (title, options) => add({ ...options, title, variant: 'danger' });
  fn.error = (title, options) => add({ ...options, title, variant: 'danger' });
  fn.dismiss = dismiss;
  fn.dismissAll = dismissAll;
  return fn;
}

/**
 * Imperative toast helper. Dispatches to the most recently mounted
 * `ToastProvider` (with `registerGlobal` enabled). Returns the toast id.
 */
export const toast: ToastFn = makeToastFn(
  (input) => {
    const target = [...globalHandlers].at(-1);
    if (!target) return '';
    return target.add(input);
  },
  (id) => {
    for (const handler of globalHandlers) handler.dismiss(id);
  },
  () => {
    for (const handler of globalHandlers) handler.dismissAll();
  },
);

const ToastContext = createContext<ToastContextValue | null>(null);

interface ToastItemProps {
  record: ToastRecord;
  dismissLabel: string;
  onDismiss: (id: string) => void;
}

function ToastItem({ record, dismissLabel, onDismiss }: ToastItemProps) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const remainingRef = useRef(record.duration);
  const startedAtRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasAutoDismiss = Number.isFinite(record.duration) && record.duration > 0;

  useEffect(() => {
    remainingRef.current = record.duration;
  }, [record.duration, record.seq]);

  useEffect(() => {
    if (!hasAutoDismiss || paused) {
      if (timerRef.current != null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (paused && startedAtRef.current != null) {
        const elapsed = Date.now() - startedAtRef.current;
        remainingRef.current = Math.max(0, remainingRef.current - elapsed);
        startedAtRef.current = null;
      }
      return;
    }

    startedAtRef.current = Date.now();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      startedAtRef.current = null;
      onDismiss(record.id);
    }, Math.max(0, remainingRef.current));

    return () => {
      if (timerRef.current != null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [hasAutoDismiss, onDismiss, paused, record.id, record.seq]);

  const isAssertive = record.variant === 'danger';

  return (
    <div
      className="prism-toast prism-root prism-edge"
      data-variant={record.variant}
      data-paused={paused || undefined}
      role={isAssertive ? 'alert' : 'status'}
      aria-live={isAssertive ? 'assertive' : 'polite'}
      aria-atomic="true"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocused(false);
        }
      }}
    >
      <div className="prism-toast__content">
        {record.title != null && <div className="prism-toast__title">{record.title}</div>}
        {record.description != null && <div className="prism-toast__description">{record.description}</div>}
        {record.action != null && <div className="prism-toast__action">{record.action}</div>}
      </div>
      <button
        type="button"
        className="prism-button prism-toast__close"
        data-size="sm"
        aria-label={record.closeLabel ?? dismissLabel}
        onClick={() => onDismiss(record.id)}
      >
        ×
      </button>
    </div>
  );
}

/**
 * Provides the Prism toast queue and renders the stacked viewport above
 * drawers, dialogs, and floating overlays (`--prism-z-toast`).
 */
export function ToastProvider({
  children,
  maxToasts = DEFAULT_MAX_TOASTS,
  defaultDuration = DEFAULT_DURATION,
  position = 'bottom-right',
  ariaLabel,
  className,
  registerGlobal = true,
}: ToastProviderProps) {
  const theme = useOptionalTheme();
  const messages = usePrismMessages();
  const [toasts, setToasts] = useState<ToastRecord[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    setToasts([]);
  }, []);

  const add = useCallback(
    (input: ToastOptions | ReactNode): string => {
      const record = normalizeOptions(input, defaultDuration);
      setToasts((current) => {
        const deduped = current.filter((item) => item.id !== record.id);
        const next = [...deduped, record];
        const limit = Math.max(1, maxToasts);
        return next.length > limit ? next.slice(next.length - limit) : next;
      });
      return record.id;
    },
    [defaultDuration, maxToasts],
  );

  useEffect(() => {
    if (!registerGlobal) return;
    const handler: GlobalHandler = { add, dismiss, dismissAll };
    globalHandlers.add(handler);
    return () => {
      globalHandlers.delete(handler);
    };
  }, [add, dismiss, dismissAll, registerGlobal]);

  const toastApi = useMemo(() => makeToastFn(add, dismiss, dismissAll), [add, dismiss, dismissAll]);

  const value = useMemo<ToastContextValue>(
    () => ({ toasts, toast: toastApi, dismiss, dismissAll }),
    [dismiss, dismissAll, toastApi, toasts],
  );

  const viewportClass = ['prism-toast-viewport', 'prism-root', className].filter(Boolean).join(' ');

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className={viewportClass}
        data-position={position}
        data-prism-theme={theme?.resolved}
        role="region"
        aria-label={ariaLabel ?? messages.toast.regionLabel}
      >
        {toasts.map((record) => (
          <ToastItem key={record.id} record={record} dismissLabel={messages.toast.dismiss} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/**
 * Access the nearest `ToastProvider` queue. Throws if called outside a provider.
 */
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a <ToastProvider>.');
  }
  return ctx;
}

/** Compound export matching other Prism kit components. */
export const Toast = Object.assign(ToastProvider, {
  Provider: ToastProvider,
  useToast,
  toast,
});
