import { Button as Primitive } from '@base-ui/react/button';
import { forwardRef } from 'react';

export type ButtonVariant = 'secondary' | 'primary' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';
export interface ButtonProps extends Primitive.Props {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button = forwardRef<HTMLElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', type = 'button', className, ...props }, ref,
) {
  return <Primitive {...props} ref={ref} type={type} data-variant={variant} data-size={size}
    className={(state) => ['prism-button', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
});
