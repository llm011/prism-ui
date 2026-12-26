import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import { Switch } from '../react/switch.js';

export interface BrowserSwitchOptions {
  /** Text shown beside the switch. Required: a switch must always be labelled. */
  label: string;
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

/** Mount a Prism Switch into an application-owned container. */
export function mountSwitch(container: HTMLElement, options: BrowserSwitchOptions) {
  const root = createRoot(container);
  const { label, checked, defaultChecked, disabled, onCheckedChange } = options;

  // The React Switch is a controlled native checkbox; this wrapper keeps local
  // state so `defaultChecked` (uncontrolled use) works as callers expect.
  function Controlled() {
    const [value, setValue] = useState(checked ?? defaultChecked ?? false);
    const isControlled = checked !== undefined;
    return (
      <Switch
        label={label}
        checked={isControlled ? checked : value}
        disabled={disabled}
        onCheckedChange={(next) => {
          if (!isControlled) setValue(next);
          onCheckedChange?.(next);
        }}
      />
    );
  }

  root.render(<Controlled />);
  return () => root.unmount();
}
