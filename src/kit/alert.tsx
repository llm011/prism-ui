import { forwardRef, type HTMLAttributes } from 'react';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';
export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
}

function AlertRoot({ variant = 'info', className, ...props }: AlertProps) {
  return <div {...props} role="alert" data-variant={variant}
    className={['prism-alert', 'prism-root', className].filter(Boolean).join(' ')} />;
}

const AlertTitle = forwardRef<HTMLHeadingElement, HTMLAttributes<HTMLHeadingElement>>(function AlertTitle({ className, ...props }, ref) {
  return <h4 {...props} ref={ref} className={['prism-alert__title', className].filter(Boolean).join(' ')} />;
});
const AlertDescription = forwardRef<HTMLParagraphElement, HTMLAttributes<HTMLParagraphElement>>(function AlertDescription({ className, ...props }, ref) {
  return <p {...props} ref={ref} className={['prism-alert__description', className].filter(Boolean).join(' ')} />;
});

/** A contextual message with a leading status bar. Plain HTML: `.prism-alert[data-variant]`. */
export const Alert = Object.assign(AlertRoot, { Title: AlertTitle, Description: AlertDescription });
