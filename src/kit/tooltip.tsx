import { Tooltip as P } from '@base-ui/react/tooltip';
import { forwardRef } from 'react';
import { useOptionalTheme } from '../react/theme.js';

const mergeClassName = <TState,>(base: string, className?: string | ((state: TState) => string | undefined)) =>
  className
    ? (state: TState) =>
        [base, typeof className === 'function' ? className(state) : className]
          .filter(Boolean)
          .join(' ')
    : base;

const Arrow = forwardRef<HTMLDivElement, P.Arrow.Props>(function TooltipArrow(
  { className, children, ...props },
  ref,
) {
  return (
    <P.Arrow
      {...props}
      ref={ref}
      className={mergeClassName('prism-arrow', className)}
    >
      {children}
    </P.Arrow>
  );
});

export interface TooltipContentProps extends Omit<P.Popup.Props, 'className'> {
  /** Match the trigger’s aria-describedby to expose this description to assistive technology. */
  id?: string;
  container?: P.Portal.Props['container'];
  side?: P.Positioner.Props['side'];
  align?: P.Positioner.Props['align'];
  sideOffset?: P.Positioner.Props['sideOffset'];
  alignOffset?: P.Positioner.Props['alignOffset'];
  collisionPadding?: P.Positioner.Props['collisionPadding'];
  className?: P.Popup.Props['className'];
  positionerClassName?: P.Positioner.Props['className'];
  /** Render the arrow pointing back to the trigger. Defaults to false. */
  arrow?: boolean;
}

const Content = forwardRef<HTMLDivElement, TooltipContentProps>(function TooltipContent(
  {
    children,
    id,
    container,
    side = 'top',
    align,
    sideOffset = 6,
    alignOffset,
    collisionPadding = 8,
    className,
    positionerClassName,
    arrow = false,
    ...popupProps
  },
  ref,
) {
  const theme = useOptionalTheme();
  return (
    <P.Portal container={container} keepMounted={!!id}>
      <P.Positioner
        className={mergeClassName('prism-float-positioner', positionerClassName)}
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
      >
        <P.Popup
          {...popupProps}
          id={id}
          role="tooltip"
          ref={ref}
          className={mergeClassName('prism-root prism-float prism-tooltip', className)}
          data-prism-theme={theme?.resolved}
        >
          {children}
          {arrow && <Arrow />}
        </P.Popup>
      </P.Positioner>
    </P.Portal>
  );
});

export { Arrow as TooltipArrow };
export const Tooltip = { Root: P.Root, Trigger: P.Trigger, Provider: P.Provider, Arrow, Content };
