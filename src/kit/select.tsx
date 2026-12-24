import { Select as Primitive } from '@base-ui/react/select';
import { forwardRef, type ReactNode } from 'react';
import { useOptionalTheme } from '../react/theme.js';

export type SelectTriggerProps = Primitive.Trigger.Props;
export type SelectItemProps = Primitive.Item.Props;
export interface SelectContentProps {
  children: ReactNode;
  /** Optional portal target for hosts that scope their own Prism tokens. */
  container?: Primitive.Portal.Props['container'];
}

const Trigger = forwardRef<HTMLButtonElement, SelectTriggerProps>(function SelectTrigger(
  { className, children, ...props }, ref,
) {
  return <Primitive.Trigger {...props} ref={ref}
    className={(state) => ['prism-select-trigger', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')}>
    {children}
    <Primitive.Icon className="prism-select-icon" aria-hidden="true">
      <svg viewBox="0 0 16 16" fill="none" focusable="false">
        <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Primitive.Icon>
  </Primitive.Trigger>;
});

function Content({ children, container }: SelectContentProps) {
  const theme = useOptionalTheme();
  return <Primitive.Portal container={container}>
    <Primitive.Positioner className="prism-select-positioner" align="start" sideOffset={6} collisionPadding={8} alignItemWithTrigger={false}>
      <Primitive.Popup className="prism-root prism-select-popup" data-prism-theme={theme?.resolved}>
        <Primitive.List className="prism-select-list">{children}</Primitive.List>
      </Primitive.Popup>
    </Primitive.Positioner>
  </Primitive.Portal>;
}

const Item = forwardRef<HTMLDivElement, SelectItemProps>(function SelectItem(
  { className, children, ...props }, ref,
) {
  return <Primitive.Item {...props} ref={ref}
    className={(state) => ['prism-select-item', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')}>
    <Primitive.ItemText className="prism-select-item-text">{children}</Primitive.ItemText>
    <Primitive.ItemIndicator className="prism-select-indicator" aria-hidden="true">✓</Primitive.ItemIndicator>
  </Primitive.Item>;
});

const Value = forwardRef<HTMLSpanElement, Primitive.Value.Props>(function SelectValue(
  { className, ...props }, ref,
) {
  return <Primitive.Value {...props} ref={ref}
    className={(state) => ['prism-select-value', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
});

export const Select = { Root: Primitive.Root, Label: Primitive.Label, Trigger, Value, Content, Item };
