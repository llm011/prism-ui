import { createRoot } from 'react-dom/client';
import { ToggleGroup } from '../kit/toggle-group.js';

export interface BrowserToggleGroupItem {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface BrowserToggleGroupOptions {
  items: BrowserToggleGroupItem[];
  defaultValue?: string[];
  value?: string[];
  multiple?: boolean;
  disabled?: boolean;
  orientation?: 'horizontal' | 'vertical';
  ariaLabel?: string;
  onValueChange?: (value: string[]) => void;
}

/** Mount a Prism ToggleGroup into an application-owned container. */
export function mountToggleGroup(container: HTMLElement, options: BrowserToggleGroupOptions) {
  const root = createRoot(container);
  root.render(
    <ToggleGroup.Root
      defaultValue={options.defaultValue}
      value={options.value}
      multiple={options.multiple}
      disabled={options.disabled}
      orientation={options.orientation}
      aria-label={options.ariaLabel}
      onValueChange={(value) => options.onValueChange?.(value)}
    >
      {options.items.map((item) => (
        <ToggleGroup.Item key={item.value} value={item.value} disabled={item.disabled}>
          {item.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>,
  );
  return () => root.unmount();
}
