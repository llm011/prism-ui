import { createRoot } from 'react-dom/client';
import type { ReactNode } from 'react';
import { Toggle } from '../kit/toggle.js';

export interface BrowserToggleOptions {
  label: ReactNode;
  defaultPressed?: boolean;
  pressed?: boolean;
  disabled?: boolean;
  value?: string;
  onPressedChange?: (pressed: boolean) => void;
}

/** Mount a Prism Toggle button into an application-owned container. */
export function mountToggle(container: HTMLElement, options: BrowserToggleOptions) {
  const root = createRoot(container);
  root.render(
    <Toggle
      defaultPressed={options.defaultPressed}
      pressed={options.pressed}
      disabled={options.disabled}
      value={options.value}
      onPressedChange={(pressed) => options.onPressedChange?.(pressed)}
    >
      {options.label}
    </Toggle>,
  );
  return () => root.unmount();
}
