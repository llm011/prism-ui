import { useId, type ChangeEvent, type InputHTMLAttributes } from 'react';
import { Input } from './input.js';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  /** Always provide one: a field without a label is unusable. */
  label: string;
  /** Helper or validation text shown under the input. */
  description?: string;
  /** Marks the field invalid and styles the description as an error. */
  invalid?: boolean;
  /** Called with the current value on every change. */
  onChange?: (value: string, event: ChangeEvent<HTMLInputElement>) => void;
}

/** A labelled text input. Native input semantics are preserved. */
export const TextField = ({ label, description, invalid, onChange, id: idProp, ...rest }: TextFieldProps) => {
  const autoId = useId();
  const id = idProp ?? autoId;
  const descId = `${id}-description`;
  return (
    <div className="prism-field">
      <label className="prism-field__label" htmlFor={id}>
        {label}
      </label>
      <Input
        {...rest}
        id={id}
        aria-invalid={invalid || undefined}
        aria-describedby={description ? descId : undefined}
        onChange={(event) => onChange?.(event.currentTarget.value, event)}
      />
      {description ? (
        <p className="prism-field__description" id={descId}>
          {description}
        </p>
      ) : null}
    </div>
  );
};
