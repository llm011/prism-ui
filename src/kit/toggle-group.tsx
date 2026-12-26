import { ToggleGroup as GroupPrimitive } from '@base-ui/react/toggle-group';
import { forwardRef, type ReactNode } from 'react';
import { Toggle as TogglePrimitive, type ToggleProps } from './toggle.js';

export type ToggleGroupProps = GroupPrimitive.Props;

export interface ToggleGroupItemProps extends ToggleProps {
  children?: ReactNode;
}

/** ToggleGroup: one or several toggles sharing a segmented container. */
export const ToggleGroup = {
  Root: forwardRef<HTMLDivElement, ToggleGroupProps>(function ToggleGroupRoot({ className, ...props }, ref) {
    return <GroupPrimitive {...props} ref={ref}
      className={(state) => ['prism-toggle-group', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
  }),
  Item: forwardRef<HTMLButtonElement, ToggleGroupItemProps>(function ToggleGroupItem({ className, ...props }, ref) {
    return <TogglePrimitive {...props} ref={ref}
      className={(state) => ['prism-button', 'prism-toggle', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
  }),
};
