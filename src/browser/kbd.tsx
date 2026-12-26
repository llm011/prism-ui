import { createRoot } from 'react-dom/client';
import { Kbd } from '../kit/kbd.js';

export interface BrowserKbdOptions {
  /** Key text. */
  text?: string;
  /** Alias of `text`. */
  label?: string;
}

/** Mount a Prism Kbd into an application-owned container. */
export function mountKbd(container: HTMLElement, options: BrowserKbdOptions = {}) {
  const root = createRoot(container);
  root.render(<Kbd>{options.text ?? options.label ?? ''}</Kbd>);
  return () => root.unmount();
}
