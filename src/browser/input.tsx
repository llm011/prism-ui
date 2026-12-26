import { createRoot } from 'react-dom/client';
import { Input } from '../react/input.js';

export interface BrowserInputOptions {
  type?: string;
  name?: string;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  ariaLabel?: string;
  onChange?: (value: string) => void;
}

/** Mount a Prism Input into an application-owned container. */
export function mountInput(container: HTMLElement, options: BrowserInputOptions = {}) {
  const root = createRoot(container);
  root.render(
    <Input
      type={options.type}
      name={options.name}
      placeholder={options.placeholder}
      value={options.value}
      defaultValue={options.defaultValue}
      disabled={options.disabled}
      aria-label={options.ariaLabel ?? options.placeholder}
      onChange={(event) => options.onChange?.(event.currentTarget.value)}
    />,
  );
  return () => root.unmount();
}
