import { forwardRef, type HTMLAttributes } from 'react';

export type PanelVariant = 'default' | 'accent' | 'inset';
export type PanelSize = 'sm' | 'md' | 'lg';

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
  /** Emphasise the border and lift the shadow on hover / focus-within. */
  interactive?: boolean;
}

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

const PanelRoot = forwardRef<HTMLElement, PanelProps>(function PanelRoot(
  { variant = 'default', size = 'md', edge, interactive = false, className, ...props },
  ref,
) {
  const showEdge = edge ?? variant !== 'inset';
  return (
    <section
      {...props}
      ref={ref}
      className={cx('prism-panel', 'prism-root', showEdge ? 'prism-edge' : undefined, className)}
      data-variant={variant}
      data-size={size}
      data-interactive={interactive || undefined}
    />
  );
});

const Header = forwardRef<HTMLElement, HTMLAttributes<HTMLElement>>(function PanelHeader({ className, ...props }, ref) {
  return <header {...props} ref={ref} className={cx('prism-panel__header', className)} />;
});

const Title = forwardRef<HTMLHeadingElement, HTMLAttributes<HTMLHeadingElement>>(function PanelTitle({ className, ...props }, ref) {
  return <h3 {...props} ref={ref} className={cx('prism-panel__title', className)} />;
});

const Description = forwardRef<HTMLParagraphElement, HTMLAttributes<HTMLParagraphElement>>(function PanelDescription({ className, ...props }, ref) {
  return <p {...props} ref={ref} className={cx('prism-panel__description', className)} />;
});

const Actions = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function PanelActions({ className, ...props }, ref) {
  return <div {...props} ref={ref} className={cx('prism-panel__actions', className)} />;
});

const Body = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function PanelBody({ className, ...props }, ref) {
  return <div {...props} ref={ref} className={cx('prism-panel__body', className)} />;
});

const Footer = forwardRef<HTMLElement, HTMLAttributes<HTMLElement>>(function PanelFooter({ className, ...props }, ref) {
  return <footer {...props} ref={ref} className={cx('prism-panel__footer', className)} />;
});

/**
 * A dashboard panel: a structured surface with a title / description / actions
 * header, a body and an optional footer. Plain HTML uses `.prism-panel` with
 * `data-variant` / `data-size` / `data-interactive` and `.prism-panel__*`.
 */
export const Panel = Object.assign(PanelRoot, { Header, Title, Description, Actions, Body, Footer });
