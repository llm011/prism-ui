import { createRoot } from 'react-dom/client';
import { Checkbox } from '../kit/checkbox.js';

export interface BrowserCheckboxOptions {
  label?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  name?: string;
  onCheckedChange?: (checked: boolean) => void;
}

/** Mount a Prism Checkbox into an application-owned container. */
export function mountCheckbox(container: HTMLElement, options: BrowserCheckboxOptions = {}) {
  const root = createRoot(container);
  root.render(
    // The kit Checkbox.Root renders its own button[role=checkbox]; a wrapping
    // <label> gives the control its accessible name, as the catalog does.
    <label className="prism-inline">
      <Checkbox.Root
        checked={options.checked}
        defaultChecked={options.defaultChecked}
        disabled={options.disabled}
        name={options.name}
        onCheckedChange={(checked) => options.onCheckedChange?.(checked)}
      >
        <Checkbox.Indicator>✓</Checkbox.Indicator>
      </Checkbox.Root>
      {options.label}
    </label>,
  );
  return () => root.unmount();
}
