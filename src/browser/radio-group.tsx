import { createRoot } from 'react-dom/client';
import { RadioGroup } from '../kit/radio-group.js';

export interface BrowserRadioItem {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface BrowserRadioGroupOptions {
  items: BrowserRadioItem[];
  name?: string;
  defaultValue?: string;
  value?: string;
  disabled?: boolean;
  /** Accessible name for the group. */
  ariaLabel?: string;
  onValueChange?: (value: string) => void;
}

/** Mount a Prism RadioGroup into an application-owned container. */
export function mountRadioGroup(container: HTMLElement, options: BrowserRadioGroupOptions) {
  const root = createRoot(container);
  root.render(
    <RadioGroup.Root
      name={options.name}
      defaultValue={options.defaultValue}
      value={options.value}
      disabled={options.disabled}
      aria-label={options.ariaLabel}
      onValueChange={(value) => options.onValueChange?.(String(value))}
    >
      {options.items.map((item) => (
        <RadioGroup.Item key={item.value} value={item.value} label={item.label} disabled={item.disabled} />
      ))}
    </RadioGroup.Root>,
  );
  return () => root.unmount();
}
