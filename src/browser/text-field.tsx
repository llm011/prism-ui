import { createRoot } from 'react-dom/client';
import { TextField } from '../react/field.js';

export interface BrowserTextFieldOptions {
  /** Visible label; always provide one. */
  label: string;
  description?: string;
  invalid?: boolean;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  name?: string;
  type?: string;
  onChange?: (value: string) => void;
}

/** Mount a Prism TextField into an application-owned container. */
export function mountTextField(container: HTMLElement, options: BrowserTextFieldOptions) {
  const root = createRoot(container);
  const { label, description, invalid, placeholder, value, defaultValue, disabled, name, type, onChange } = options;
  root.render(
    <TextField
      label={label}
      description={description}
      invalid={invalid}
      placeholder={placeholder}
      value={value}
      defaultValue={defaultValue}
      disabled={disabled}
      name={name}
      type={type}
      onChange={(next) => onChange?.(next)}
    />,
  );
  return () => root.unmount();
}
