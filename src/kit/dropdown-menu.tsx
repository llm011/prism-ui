import { Menu as P } from '@base-ui/react/menu';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { useOptionalTheme } from '../react/theme.js';

const mergeClassName = <TState,>(base: string, className?: string | ((state: TState) => string | undefined)) =>
  className
    ? (state: TState) =>
        [base, typeof className === 'function' ? className(state) : className]
          .filter(Boolean)
          .join(' ')
    : base;

const ChevronIcon = () => (
  <svg
    className="prism-menu-chevron"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m9 6 6 6-6 6" />
  </svg>
);

const CheckIcon = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m5 12 4 4L19 6" />
  </svg>
);

const DotIcon = () => (
  <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true">
    <circle cx="5" cy="5" r="3.5" />
  </svg>
);

export interface DropdownMenuContentProps extends Omit<P.Popup.Props, 'className'> {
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

interface MenuPopupContentProps extends DropdownMenuContentProps {
  positionerExtraClass?: string;
}

const MenuPopup = forwardRef<HTMLDivElement, MenuPopupContentProps>(function MenuPopup(
  {
    children,
    container,
    side = 'bottom',
    align = 'start',
    sideOffset = 6,
    alignOffset = 0,
    collisionPadding = 8,
    className,
    positionerClassName,
    arrow = false,
    positionerExtraClass,
    ...popupProps
  },
  ref,
) {
  const theme = useOptionalTheme();
  return (
    <P.Portal container={container}>
      <P.Positioner
        className={mergeClassName(
          ['prism-float-positioner', positionerExtraClass].filter(Boolean).join(' '),
          positionerClassName,
        )}
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
      >
        <P.Popup
          {...popupProps}
          ref={ref}
          className={mergeClassName('prism-root prism-float prism-menu', className)}
          data-prism-theme={theme?.resolved}
        >
          {children}
        </P.Popup>
        {arrow && (
          <P.Arrow className="prism-arrow" />
        )}
      </P.Positioner>
    </P.Portal>
  );
});

const Content = forwardRef<HTMLDivElement, DropdownMenuContentProps>(function DropdownMenuContent(
  props,
  ref,
) {
  return <MenuPopup {...props} ref={ref} />;
});

const SubContent = forwardRef<HTMLDivElement, DropdownMenuContentProps>(function DropdownMenuSubContent(
  { side = 'right', align = 'start', alignOffset = -3, sideOffset = 0, ...props },
  ref,
) {
  return (
    <MenuPopup
      {...props}
      ref={ref}
      side={side}
      align={align}
      alignOffset={alignOffset}
      sideOffset={sideOffset}
      positionerExtraClass="prism-sub-positioner"
    />
  );
});

export interface DropdownMenuItemProps extends P.Item.Props {
  /** Visual tone; `'destructive'` highlights dangerous actions with the danger token. */
  variant?: 'default' | 'destructive';
  /** Indent the item label to align with icon/indicator items. */
  inset?: boolean;
}

const Item = forwardRef<HTMLElement, DropdownMenuItemProps>(function DropdownMenuItem(
  { className, variant = 'default', inset = false, ...props },
  ref,
) {
  return (
    <P.Item
      {...props}
      ref={ref}
      data-variant={variant}
      data-inset={inset ? '' : undefined}
      className={mergeClassName('prism-menu-item', className)}
    />
  );
});

export interface DropdownMenuSubTriggerProps extends P.SubmenuTrigger.Props {
  /** Hide the trailing chevron icon. Defaults to false. */
  hideChevron?: boolean;
  variant?: 'default' | 'destructive';
  inset?: boolean;
}

const SubTrigger = forwardRef<HTMLElement, DropdownMenuSubTriggerProps>(function DropdownMenuSubTrigger(
  { className, children, hideChevron = false, variant = 'default', inset = false, ...props },
  ref,
) {
  return (
    <P.SubmenuTrigger
      {...props}
      ref={ref}
      data-variant={variant}
      data-inset={inset ? '' : undefined}
      className={mergeClassName('prism-menu-item prism-menu-sub-trigger', className)}
    >
      {children}
      {!hideChevron && <ChevronIcon />}
    </P.SubmenuTrigger>
  );
});

export interface DropdownMenuCheckboxItemProps extends P.CheckboxItem.Props {
  /** Custom indicator node (or false to omit the indicator slot). Defaults to a check icon. */
  indicator?: ReactNode | false;
}

const CheckboxItem = forwardRef<HTMLElement, DropdownMenuCheckboxItemProps>(function DropdownMenuCheckboxItem(
  { className, children, indicator, ...props },
  ref,
) {
  return (
    <P.CheckboxItem {...props} ref={ref} className={mergeClassName('prism-menu-item prism-menu-choice-item', className)}>
      {indicator !== false && (
        <span className="prism-menu-indicator-slot" aria-hidden="true">
          <P.CheckboxItemIndicator>{indicator ?? <CheckIcon />}</P.CheckboxItemIndicator>
        </span>
      )}
      {children}
    </P.CheckboxItem>
  );
});

export interface DropdownMenuRadioItemProps extends P.RadioItem.Props {
  /** Custom indicator node (or false to omit the indicator slot). Defaults to a dot icon. */
  indicator?: ReactNode | false;
}

const RadioItem = forwardRef<HTMLElement, DropdownMenuRadioItemProps>(function DropdownMenuRadioItem(
  { className, children, indicator, ...props },
  ref,
) {
  return (
    <P.RadioItem {...props} ref={ref} className={mergeClassName('prism-menu-item prism-menu-choice-item', className)}>
      {indicator !== false && (
        <span className="prism-menu-indicator-slot" aria-hidden="true">
          <P.RadioItemIndicator>{indicator ?? <DotIcon />}</P.RadioItemIndicator>
        </span>
      )}
      {children}
    </P.RadioItem>
  );
});

export interface DropdownMenuLabelProps extends P.GroupLabel.Props {
  inset?: boolean;
}

const GroupLabel = forwardRef<HTMLDivElement, DropdownMenuLabelProps>(function DropdownMenuGroupLabel(
  { className, inset = false, ...props },
  ref,
) {
  return (
    <P.GroupLabel
      {...props}
      ref={ref}
      data-inset={inset ? '' : undefined}
      className={(state) =>
        ['prism-menu-label', typeof className === 'function' ? className(state) : className]
          .filter(Boolean)
          .join(' ')
      }
    />
  );
});

const Shortcut = forwardRef<HTMLSpanElement, ComponentPropsWithoutRef<'span'>>(function DropdownMenuShortcut(
  { className, ...props },
  ref,
) {
  return (
    <span
      {...props}
      ref={ref}
      aria-hidden="true"
      className={['prism-menu-shortcut', className].filter(Boolean).join(' ')}
    />
  );
});

export {
  SubContent as DropdownMenuSubContent,
  SubTrigger as DropdownMenuSubTrigger,
};

export const DropdownMenu = {
  Root: P.Root,
  Trigger: P.Trigger,
  Portal: P.Portal,
  Item,
  Separator: P.Separator,
  Content,
  Group: P.Group,
  Label: GroupLabel,
  GroupLabel,
  Sub: P.SubmenuRoot,
  Submenu: P.SubmenuRoot,
  SubTrigger,
  SubmenuTrigger: SubTrigger,
  SubContent,
  CheckboxItem,
  CheckboxItemIndicator: P.CheckboxItemIndicator,
  RadioGroup: P.RadioGroup,
  RadioItem,
  RadioItemIndicator: P.RadioItemIndicator,
  Arrow: P.Arrow,
  Shortcut,
};
