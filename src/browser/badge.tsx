import { createRoot } from 'react-dom/client';
import { Badge, type BadgeVariant } from '../kit/badge.js';

export interface BrowserBadgeOptions {
  /** Badge text. */
  text?: string;
  /** Alias of `text`. */
  label?: string;
  variant?: BadgeVariant;
}

/** Mount a Prism Badge into an application-owned container. */
export function mountBadge(container: HTMLElement, options: BrowserBadgeOptions = {}) {
  const root = createRoot(container);
  root.render(<Badge variant={options.variant}>{options.text ?? options.label ?? ''}</Badge>);
  return () => root.unmount();
}
