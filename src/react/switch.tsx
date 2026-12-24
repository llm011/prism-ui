import { useId } from 'react';

export interface SwitchProps {
  /** Reflects the pressed state. Defaults to false. */
  checked: boolean;
  /** Called with the next state when the user toggles. */
  onCheckedChange: (checked: boolean) => void;
  /** Text shown beside the switch. Required: a switch must always be labelled. */
  label: string;
  /** Disables the switch. */
  disabled?: boolean;
}

/** A native checkbox styled as a switch. Keeps native form participation. */
export const Switch = ({ checked, onCheckedChange, label, disabled }: SwitchProps) => {
  const id = useId();
  return (
    <label className="prism-switch" data-disabled={disabled || undefined}>
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onCheckedChange(event.target.checked)}
        className="prism-switch__input"
      />
      <span className="prism-switch__track" aria-hidden="true">
        <span className="prism-switch__thumb" />
      </span>
      <span className="prism-switch__label">{label}</span>
    </label>
  );
};
