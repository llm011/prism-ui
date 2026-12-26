import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import { Switch } from '../react/switch.js';

/** Returned by `mountSwitch`: call it to unmount; `update` pushes new options. */
export interface BrowserSwitchHandle {
  (): void;
  /** Replace options (for example a controlled `checked`) without re-mounting. */
  update(next: Partial<BrowserSwitchOptions>): void;
}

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

  // `checked` defined => controlled: the value comes from the prop and the
  // host pushes the next one from `onCheckedChange` (or `update()`); the
  // switch never changes on its own. `checked` omitted => uncontrolled: the
  // React Switch keeps its own state, seeded by `defaultChecked`.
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
  const handle = Object.assign(unmount, {
    update(next: Partial<BrowserSwitchOptions>) {
      current = { ...current, ...next };
      bump?.();
    },
  });
  return handle satisfies BrowserSwitchHandle;
}
