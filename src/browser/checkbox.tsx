import { createRoot } from 'react-dom/client';
import { Checkbox } from '../kit/checkbox.js';

export interface BrowserCheckboxOptions {
  label?: string;
  /** Controlled checked state (`true` or `false`). */
  checked?: boolean;
  /** Render the mixed/indeterminate state. */
  indeterminate?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  name?: string;
  onCheckedChange?: (checked: boolean) => void;
}

/** Mount a Prism Checkbox into an application-owned container. */
export function mountCheckbox(container: HTMLElement, options: BrowserCheckboxOptions = {}) {
  const root = createRoot(container);
  const { label, checked, indeterminate, defaultChecked, disabled, name, onCheckedChange } = options;

  // Pass `checked` only when the caller owns the state. Base UI's Checkbox
  // keeps the toggled state itself when the prop is omitted (the same way a
  // native <input type="checkbox"> does); forwarding `undefined` would be the
  // same as not passing it. A controlled caller updates `checked` from
  // `onCheckedChange`, so it does not need local state here.
  root.render(
    // The kit Checkbox.Root renders its own button[role=checkbox]; a wrapping
    // <label> gives the control its accessible name, as the catalog does.
    <label className="prism-inline">
      <Checkbox.Root
        checked={checked}
        indeterminate={indeterminate}
        defaultChecked={defaultChecked}
        disabled={disabled}
        name={name}
        onCheckedChange={(next) => onCheckedChange?.(next)}
      >
        <Checkbox.Indicator>✓</Checkbox.Indicator>
      </Checkbox.Root>
      {label}
    </label>,
  );
  return () => root.unmount();
}
