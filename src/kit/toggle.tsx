import { Toggle as TogglePrimitive } from '@base-ui/react/toggle';
import { forwardRef } from 'react';

export type ToggleProps = TogglePrimitive.Props;

/** Toggle: a two-state button. Styled with `prism-button prism-toggle`; pressed state uses `data-pressed`. */
export const Toggle = forwardRef<HTMLButtonElement, ToggleProps>(function Toggle({ className, ...props }, ref) {
  return <TogglePrimitive {...props} ref={ref}
    className={(state) => ['prism-button', 'prism-toggle', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
});
