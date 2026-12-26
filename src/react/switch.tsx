import { useId, useState } from 'react';

export interface SwitchProps {
  /** Reflects the pressed state. When omitted the switch manages its own state. */
  checked?: boolean;
  /** Initial state for the uncontrolled case. */
  defaultChecked?: boolean;
  /** Called with the next state when the user toggles. */
  onCheckedChange: (checked: boolean) => void;
  /** Text shown beside the switch. Required: a switch must always be labelled. */
  label: string;
  /** Disables the switch. */
  disabled?: boolean;
}

/**
 * A native checkbox styled as a switch. Keeps native form participation.
 *
 * Controlled when `checked` is passed; uncontrolled (local state starting at
 * `defaultChecked`) when it is omitted — the same split a native checkbox has.
 */
export const Switch = ({ checked, defaultChecked, onCheckedChange, label, disabled }: SwitchProps) => {
  const id = useId();
  const [internal, setInternal] = useState(defaultChecked ?? false);
  const isControlled = checked !== undefined;
  const value = isControlled ? checked : internal;
  return (
    <label className="prism-switch" data-disabled={disabled || undefined}>
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={value}
        disabled={disabled}
        onChange={(event) => {
          const next = event.target.checked;
          if (!isControlled) setInternal(next);
          onCheckedChange(next);
        }}
        className="prism-switch__input"
      />
      <span className="prism-switch__track" aria-hidden="true">
        <span className="prism-switch__thumb" />
      </span>
      <span className="prism-switch__label">{label}</span>
    </label>
  );
};
