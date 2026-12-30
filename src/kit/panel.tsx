import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useId,
  useMemo,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { Spinner } from './spinner.js';
import { usePrismMessages } from './i18n.js';

export type PanelVariant = 'default' | 'accent' | 'inset';
export type PanelSize = 'sm' | 'md' | 'lg';
export type PanelBodyPadding = 'default' | 'none';

export interface PanelProps extends HTMLAttributes<HTMLElement> {
  /**
   * Surface treatment. `default` is the raised glass panel, `accent` adds the
   * prism spectral frame (cool → mid → warm) and a faint accent wash, and
   * `inset` is a muted inner well for nested sections (no glass, no shadow).
   */
  variant?: PanelVariant;
  /** Padding and title size: `sm`, `md` (default) or `lg`. */
  size?: PanelSize;
  /** Render the prism refraction hairline and glass sheen (default true; inset panels default false). */
  edge?: boolean;
  /**
   * Emphasise the border and lift the shadow on hover / focus-within / focus-visible.
   * Defaults `tabIndex={0}` when `tabIndex` is not explicitly provided so keyboard
   * navigation reaches `:focus-visible`.
   */
  interactive?: boolean;
  /** Remove inner padding from `Panel.Body` (convenient for embedded tables or charts). */
  flush?: boolean;
  /** Body padding control: `'default'` or `'none'` (alias for `flush`). */
  bodyPadding?: PanelBodyPadding;
  /** Draw `--prism-border-1` dividers beneath `Panel.Header` and above `Panel.Footer`. */
  divider?: boolean;
  /** Keep `Panel.Header` pinned when the panel body scrolls inside a bounded container. */
  stickyHeader?: boolean;
  /** Make the panel expandable/collapsible via an accessible trigger in `Panel.Header`. */
  collapsible?: boolean;
  /** Controlled open state when `collapsible` is true. */
  open?: boolean;
  /** Initial open state when `collapsible` is true and uncontrolled (default `true`). */
  defaultOpen?: boolean;
  /** Called when the collapsible panel toggles open/closed. */
  onOpenChange?: (open: boolean) => void;
  /** Show a lightweight loading indicator in `Panel.Body` and set `aria-busy`. */
  loading?: boolean;
  /** Lightweight empty-state content rendered in `Panel.Body` when not loading. */
  empty?: ReactNode;
}

export interface PanelTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  /** Optional leading icon slot rendered beside the title text. */
  icon?: ReactNode;
}

interface PanelContextValue {
  collapsible: boolean;
  isOpen: boolean;
  toggle: () => void;
  bodyId: string;
  loading: boolean;
  empty?: ReactNode;
}

const PanelContext = createContext<PanelContextValue | null>(null);

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

const PanelRoot = forwardRef<HTMLElement, PanelProps>(function PanelRoot(
  {
    variant = 'default',
    size = 'md',
    edge,
    interactive = false,
    flush = false,
    bodyPadding = 'default',
    divider = false,
    stickyHeader = false,
    collapsible = false,
    open,
    defaultOpen = true,
    onOpenChange,
    loading = false,
    empty,
    tabIndex,
    className,
    ...props
  },
  ref,
) {
  const showEdge = edge ?? variant !== 'inset';
  const isFlush = flush || bodyPadding === 'none';
  const isControlled = open !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const isOpen = collapsible ? (isControlled ? open : uncontrolledOpen) : true;
  const bodyId = useId();

  const toggle = useCallback(() => {
    if (!collapsible) return;
    const next = !isOpen;
    if (!isControlled) setUncontrolledOpen(next);
    onOpenChange?.(next);
  }, [collapsible, isControlled, isOpen, onOpenChange]);

  const contextValue = useMemo<PanelContextValue>(
    () => ({ collapsible, isOpen, toggle, bodyId, loading, empty }),
    [bodyId, collapsible, empty, isOpen, loading, toggle],
  );

  return (
    <PanelContext.Provider value={contextValue}>
      <section
        {...props}
        ref={ref}
        tabIndex={interactive ? (tabIndex ?? 0) : tabIndex}
        className={cx('prism-panel', 'prism-root', showEdge ? 'prism-edge' : undefined, className)}
        data-variant={variant}
        data-size={size}
        data-interactive={interactive || undefined}
        data-flush={isFlush || undefined}
        data-divider={divider || undefined}
        data-sticky-header={stickyHeader || undefined}
        data-collapsible={collapsible || undefined}
        data-open={collapsible ? String(isOpen) : undefined}
        data-loading={loading || undefined}
        aria-busy={loading || undefined}
      />
    </PanelContext.Provider>
  );
});

const Header = forwardRef<HTMLElement, HTMLAttributes<HTMLElement>>(function PanelHeader({ className, ...props }, ref) {
  return <header {...props} ref={ref} className={cx('prism-panel__header', className)} />;
});

const Title = forwardRef<HTMLHeadingElement, PanelTitleProps>(function PanelTitle(
  { className, icon, children, ...props },
  ref,
) {
  const ctx = useContext(PanelContext);
  const messages = usePrismMessages();
  const content = (
    <>
      {icon != null && (
        <span className="prism-panel__title-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </>
  );

  if (ctx?.collapsible) {
    return (
      <h3 {...props} ref={ref} className={cx('prism-panel__title', className)}>
        <button
          type="button"
          className="prism-panel__collapse-trigger"
          aria-expanded={ctx.isOpen}
          aria-controls={ctx.bodyId}
          title={ctx.isOpen ? messages.panel.collapse : messages.panel.expand}
          onClick={ctx.toggle}
        >
          <span className="prism-panel__chevron" aria-hidden="true" data-open={ctx.isOpen ? 'true' : 'false'}>
            ▸
          </span>
          {content}
        </button>
      </h3>
    );
  }

  return (
    <h3 {...props} ref={ref} className={cx('prism-panel__title', className)}>
      {content}
    </h3>
  );
});

const Description = forwardRef<HTMLParagraphElement, HTMLAttributes<HTMLParagraphElement>>(function PanelDescription(
  { className, ...props },
  ref,
) {
  return <p {...props} ref={ref} className={cx('prism-panel__description', className)} />;
});

const Actions = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function PanelActions(
  { className, ...props },
  ref,
) {
  return <div {...props} ref={ref} className={cx('prism-panel__actions', className)} />;
});

const Body = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function PanelBody(
  { className, id, hidden, children, ...props },
  ref,
) {
  const ctx = useContext(PanelContext);
  const messages = usePrismMessages();
  const isHidden = hidden ?? (ctx?.collapsible ? !ctx.isOpen : false);
  const bodyContent = ctx?.loading ? (
    <div className="prism-panel__state prism-panel__loading" role="status" aria-live="polite">
      <Spinner size="sm" role={undefined} aria-label={undefined} aria-hidden="true" />
      <span>{messages.panel.loading}</span>
    </div>
  ) : ctx?.empty != null ? (
    <div className="prism-panel__state prism-panel__empty" role="status">
      {ctx.empty}
    </div>
  ) : (
    children
  );

  return (
    <div
      {...props}
      ref={ref}
      id={id ?? (ctx?.collapsible ? ctx.bodyId : undefined)}
      hidden={isHidden}
      className={cx('prism-panel__body', className)}
    >
      {bodyContent}
    </div>
  );
});

const Footer = forwardRef<HTMLElement, HTMLAttributes<HTMLElement>>(function PanelFooter({ className, ...props }, ref) {
  return <footer {...props} ref={ref} className={cx('prism-panel__footer', className)} />;
});

/**
 * A dashboard panel: a structured surface with a title / description / actions
 * header, a body and an optional footer. Plain HTML uses `.prism-panel` with
 * `data-variant` / `data-size` / `data-interactive` / `data-flush` / `data-divider`
 * / `data-sticky-header` and `.prism-panel__*`.
 */
export const Panel = Object.assign(PanelRoot, { Header, Title, Description, Actions, Body, Footer });
