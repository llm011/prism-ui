import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import { Switch } from '../react/switch.js';

export interface BrowserSwitchOptions {
  /** Text shown beside the switch. Required: a switch must always be labelled. */
  label: string;
  /** Controlled state: when set, the switch reflects it instead of local state. */
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

/** Mount a Prism Switch into an application-owned container. */
export function mountSwitch(container: HTMLElement, options: BrowserSwitchOptions) {
  const root = createRoot(container);
  let current = options;

  // Pass `checked` only when the caller owns the state: the React Switch keeps
  // its own state for `defaultChecked` when `checked` is omitted. A controlled
  // host passes `checked` and pushes a new value through `update()`.
  function Mounted() {
    return (
      <Switch
        label={current.label}
        checked={current.checked}
        defaultChecked={current.defaultChecked}
        disabled={current.disabled}
        onCheckedChange={(next) => current.onCheckedChange?.(next)}
      />
    );
  }

  let bump: (() => void) | null = null;
  function Versioned() {
    const [, setTick] = useState(0);
    bump = () => setTick((t) => t + 1);
    return <Mounted />;
  }

  root.render(<Versioned />);
  const unmount = () => root.unmount();
  return Object.assign(unmount, {
    /** Replace options (for example a controlled `checked`) without re-mounting. */
    update(next: Partial<BrowserSwitchOptions>) {
      current = { ...current, ...next };
      bump?.();
    },
  });
}
