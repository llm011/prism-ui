import { createRoot } from 'react-dom/client';
import { Select } from '../kit/select.js';

export interface BrowserSelectItem {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface BrowserSelectOptions {
  items: BrowserSelectItem[];
  name?: string;
  /** Visible label above the trigger. */
  label?: string;
  placeholder?: string;
  defaultValue?: string;
  value?: string;
  disabled?: boolean;
  onValueChange?: (value: string | null) => void;
}

/** Mount a Prism Select into an application-owned container. */
export function mountSelect(container: HTMLElement, options: BrowserSelectOptions) {
  const root = createRoot(container);
  root.render(
    <Select.Root
      items={options.items}
      name={options.name}
      defaultValue={options.defaultValue}
      value={options.value}
      disabled={options.disabled}
      onValueChange={(value) => options.onValueChange?.(value as string | null)}
    >
      {options.label != null && <Select.Label>{options.label}</Select.Label>}
      <Select.Trigger aria-label={options.label ?? options.placeholder} disabled={options.disabled}>
        <Select.Value placeholder={options.placeholder ?? 'Select…'} />
      </Select.Trigger>
      <Select.Content container={container.closest<HTMLElement>('[data-prism-theme]') ?? undefined}>
        {options.items.map((item) => (
          <Select.Item key={item.value} value={item.value} disabled={item.disabled}>{item.label}</Select.Item>
        ))}
      </Select.Content>
    </Select.Root>,
  );
  return () => root.unmount();
}
