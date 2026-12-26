import { createRoot } from 'react-dom/client';
import { Spinner, type SpinnerSize } from '../kit/spinner.js';

export interface BrowserSpinnerOptions {
  size?: SpinnerSize;
  label?: string;
}

/** Mount a Prism Spinner into an application-owned container. */
export function mountSpinner(container: HTMLElement, options: BrowserSpinnerOptions = {}) {
  const root = createRoot(container);
  root.render(<Spinner size={options.size} label={options.label} />);
  return () => root.unmount();
}
