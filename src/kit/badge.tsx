import { forwardRef, type HTMLAttributes } from 'react';

export type BadgeVariant = 'secondary' | 'primary' | 'success' | 'warning' | 'danger' | 'outline';
export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

/** A compact status label. Plain HTML equivalent: `<span class="prism-badge" data-variant="primary">`. */
export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge({ variant = 'secondary', className, ...props }, ref) {
  return <span {...props} ref={ref} data-variant={variant}
    className={['prism-badge', 'prism-root', className].filter(Boolean).join(' ')} />;
});
