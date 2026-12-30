import { forwardRef, type HTMLAttributes } from 'react';
import { usePrismMessages } from './i18n.js';

export type SpinnerSize = 'sm' | 'md' | 'lg';
export interface SpinnerProps extends HTMLAttributes<HTMLSpanElement> {
  size?: SpinnerSize;
  /** Accessible label; defaults to active i18n `common.loading`. */
  label?: string;
}

/** A decorative CSS-only busy indicator. Respects prefers-reduced-motion. */
export const Spinner = forwardRef<HTMLSpanElement, SpinnerProps>(function Spinner(
  { size = 'md', label, className, ...props }, ref,
) {
  const messages = usePrismMessages();
  return <span {...props} ref={ref} role="status" aria-label={label ?? messages.common.loading} data-size={size}
    className={['prism-spinner', 'prism-root', className].filter(Boolean).join(' ')} />;
});
