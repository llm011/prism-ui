import { createRoot } from 'react-dom/client';
import { Button, type ButtonProps } from '../kit/button.js';

/** Mount into an application-owned container; call the returned function to unmount. */
export function mountButton(container: HTMLElement, props: Omit<ButtonProps, 'children'> & { label: string }) {
  const root = createRoot(container);
  const { label, ...options } = props;
  root.render(<Button {...options}>{label}</Button>);
  return () => root.unmount();
}
