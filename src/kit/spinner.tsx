import { forwardRef, type HTMLAttributes } from 'react';

export type SpinnerSize = 'sm' | 'md' | 'lg';
export interface SpinnerProps extends HTMLAttributes<HTMLSpanElement> {
  size?: SpinnerSize;
  /** Accessible label; defaults to "Loading". */
  label?: string;
}

/** A decorative CSS-only busy indicator. Respects prefers-reduced-motion. */
export const Spinner = forwardRef<HTMLSpanElement, SpinnerProps>(function Spinner(
  { size = 'md', label = 'Loading', className, ...props }, ref,
) {
  return <span {...props} ref={ref} role="status" aria-label={label} data-size={size}
    className={['prism-spinner', 'prism-root', className].filter(Boolean).join(' ')} />;
});
