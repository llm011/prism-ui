import { forwardRef, type HTMLAttributes } from 'react';

export interface KbdProps extends HTMLAttributes<HTMLElement> {}

/** Keyboard key styling for `<kbd>`. Plain HTML: `<kbd class="prism-kbd">Ctrl</kbd>`. */
export const Kbd = forwardRef<HTMLElement, KbdProps>(function Kbd({ className, ...props }, ref) {
  return <kbd {...props} ref={ref} className={['prism-kbd', 'prism-root', className].filter(Boolean).join(' ')} />;
});
