import { createRoot } from 'react-dom/client';
import { Separator } from '../kit/separator.js';

export interface BrowserSeparatorOptions {
  orientation?: 'horizontal' | 'vertical';
}

/** Mount a Prism Separator into an application-owned container. */
export function mountSeparator(container: HTMLElement, options: BrowserSeparatorOptions = {}) {
  const root = createRoot(container);
  root.render(<Separator orientation={options.orientation} />);
  return () => root.unmount();
}
