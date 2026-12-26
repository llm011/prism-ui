import { createRoot } from 'react-dom/client';
import { Alert, type AlertVariant } from '../kit/alert.js';

export interface BrowserAlertOptions {
  variant?: AlertVariant;
  title?: string;
  description?: string;
  /** Plain-text body, shown instead of a description when both are absent. */
  children?: string;
}

/** Mount a Prism Alert into an application-owned container. */
export function mountAlert(container: HTMLElement, options: BrowserAlertOptions) {
  const root = createRoot(container);
  const body = options.children ?? options.description;
  root.render(
    <Alert variant={options.variant}>
      {options.title != null && <Alert.Title>{options.title}</Alert.Title>}
      {body != null && <Alert.Description>{body}</Alert.Description>}
    </Alert>,
  );
  return () => root.unmount();
}
