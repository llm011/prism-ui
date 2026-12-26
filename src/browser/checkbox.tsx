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

  // Two paths, as with a native checkbox:
  //   - `checked` defined  -> controlled: Base UI mirrors the prop and only
  //     reports `onCheckedChange`; the host must update `checked` (that is
  //     what makes a controlled checkbox stay in sync).
  //   - `checked` omitted  -> uncontrolled: Base UI keeps the toggled state
  //     itself, seeded by `defaultChecked`, so plain clicks just work.
  // Both are the same prop split Base UI documents; no local state is needed.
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
