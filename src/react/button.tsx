import { forwardRef, type ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'secondary' | 'primary' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual emphasis. Defaults to "secondary". */
  variant?: ButtonVariant;
  /** Control height. Defaults to "md". */
  size?: ButtonSize;
  /** Renders an `<a>` when set. Use for navigation, not for actions. */
  href?: string;
}

/**
 * A native `<button>` with Prism styling. It keeps every native behaviour —
 * form submission, `disabled`, keyboard activation — because it *is* a button.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', type = 'button', className, ...rest },
  ref,
) {
  const classes = ['prism-button', className].filter(Boolean).join(' ');
  return <button {...rest} ref={ref} type={type} className={classes} data-variant={variant} data-size={size} />;
});
