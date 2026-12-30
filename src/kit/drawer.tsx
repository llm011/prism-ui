import { Dialog as Primitive } from '@base-ui/react/dialog';
import { forwardRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { useOptionalTheme } from '../react/theme.js';
import { usePrismMessages } from './i18n.js';

export type DrawerSide = 'right' | 'left' | 'bottom' | 'top';
export type DrawerSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

export type DrawerProps = Primitive.Root.Props;
export type DrawerTriggerProps = Primitive.Trigger.Props;
export type DrawerCloseProps = Primitive.Close.Props;

export interface DrawerContentProps {
  /** Edge of the viewport the drawer slides from (default `'right'`). */
  side?: DrawerSide;
  /** Preset size along the slide axis (default `'md'`). Override with `--prism-drawer-width` / `--prism-drawer-height`. */
  size?: DrawerSize;
  /** Additional class names on the popup surface. */
  className?: string;
  /** Inline styles on the popup surface (useful for `--prism-drawer-width` / `--prism-drawer-height`). */
  style?: CSSProperties;
  /** Pass a container when tokens are scoped outside the Prism ThemeProvider. */
  container?: Primitive.Portal.Props['container'];
  /** Accessible name when no `Drawer.Title` or `title` prop is rendered. */
  'aria-label'?: string;
  /** Shorthand title rendered inside a default header. */
  title?: ReactNode;
  /** Shorthand description rendered below `title`. */
  description?: ReactNode;
  /** Shorthand footer rendered below `children`. */
  footer?: ReactNode;
  /** Show the close button in the shorthand header (default `true` when `title` is set). */
  showClose?: boolean;
  /** Accessible label for the shorthand close button (defaults to active i18n `drawer.close`). */
  closeLabel?: string;
  children?: ReactNode;
}

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

function DrawerContent({
  side = 'right',
  size = 'md',
  className,
  style,
  container,
  'aria-label': ariaLabel,
  title,
  description,
  footer,
  showClose = true,
  closeLabel,
  children,
}: DrawerContentProps) {
  const theme = useOptionalTheme();
  const messages = usePrismMessages();
  const hasShorthandHeader = title != null || description != null;

  return (
    <Primitive.Portal container={container}>
      <Primitive.Backdrop forceRender className="prism-drawer-backdrop" data-prism-theme={theme?.resolved} />
      <Primitive.Popup
        data-prism-theme={theme?.resolved}
        data-side={side}
        data-size={size}
        aria-label={ariaLabel}
        className={cx('prism-drawer-popup', 'prism-root', 'prism-edge', className)}
        style={style}
      >
        {hasShorthandHeader ? (
          <>
            <DrawerHeader>
              <div className="prism-drawer__heading">
                {title != null && <DrawerTitle>{title}</DrawerTitle>}
                {description != null && <DrawerDescription>{description}</DrawerDescription>}
              </div>
              {showClose && (
                <Primitive.Close className="prism-button prism-drawer__close" data-size="sm" aria-label={closeLabel ?? messages.drawer.close}>
                  ×
                </Primitive.Close>
              )}
            </DrawerHeader>
            {children != null && <DrawerBody>{children}</DrawerBody>}
            {footer != null && <DrawerFooter>{footer}</DrawerFooter>}
          </>
        ) : (
          children
        )}
      </Primitive.Popup>
    </Primitive.Portal>
  );
}

const DrawerHeader = forwardRef<HTMLElement, HTMLAttributes<HTMLElement>>(function DrawerHeader(
  { className, ...props },
  ref,
) {
  return <header {...props} ref={ref} className={cx('prism-drawer__header', className)} />;
});

const mergeClassName = <S,>(
  base: string,
  extra: string | ((state: S) => string | undefined) | undefined,
): string | ((state: S) => string | undefined) => {
  if (typeof extra === 'function') {
    return (state: S) => cx(base, extra(state));
  }
  return cx(base, extra);
};

const DrawerTitle = forwardRef<HTMLHeadingElement, Primitive.Title.Props>(function DrawerTitle(
  { className, ...props },
  ref,
) {
  return <Primitive.Title {...props} ref={ref} className={mergeClassName('prism-drawer__title', className)} />;
});

const DrawerDescription = forwardRef<HTMLParagraphElement, Primitive.Description.Props>(function DrawerDescription(
  { className, ...props },
  ref,
) {
  return <Primitive.Description {...props} ref={ref} className={mergeClassName('prism-drawer__description', className)} />;
});

const DrawerBody = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function DrawerBody(
  { className, ...props },
  ref,
) {
  return <div {...props} ref={ref} className={cx('prism-drawer__body', className)} />;
});

const DrawerFooter = forwardRef<HTMLElement, HTMLAttributes<HTMLElement>>(function DrawerFooter(
  { className, ...props },
  ref,
) {
  return <footer {...props} ref={ref} className={cx('prism-drawer__footer', className)} />;
});

/**
 * A slide-over drawer built on `@base-ui/react/dialog`. Supports `side`,
 * preset sizes, nested stacking beneath `Dialog` / floating overlays, Esc and
 * backdrop dismissal, focus trap + focus return, and scroll locking.
 */
export const Drawer = Object.assign(
  function Drawer(props: DrawerProps) {
    return <Primitive.Root {...props} />;
  },
  {
    Trigger: Primitive.Trigger,
    Content: DrawerContent,
    Header: DrawerHeader,
    Title: DrawerTitle,
    Description: DrawerDescription,
    Body: DrawerBody,
    Footer: DrawerFooter,
    Close: Primitive.Close,
  },
);
