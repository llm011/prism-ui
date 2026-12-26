import { createRoot } from 'react-dom/client';
import { Textarea } from '../react/textarea.js';

export interface BrowserTextareaOptions {
  placeholder?: string;
  rows?: number;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  name?: string;
  ariaLabel?: string;
  onChange?: (value: string) => void;
}

/** Mount a Prism Textarea into an application-owned container. */
export function mountTextarea(container: HTMLElement, options: BrowserTextareaOptions = {}) {
  const root = createRoot(container);
  root.render(
    <Textarea
      placeholder={options.placeholder}
      rows={options.rows}
      value={options.value}
      defaultValue={options.defaultValue}
      disabled={options.disabled}
      name={options.name}
      aria-label={options.ariaLabel ?? options.placeholder}
      onChange={(event) => options.onChange?.(event.currentTarget.value)}
    />,
  );
  return () => root.unmount();
}
