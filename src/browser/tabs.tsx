import { createRoot } from 'react-dom/client';
import type { ReactNode } from 'react';
import { Tabs } from '../kit/tabs.js';

export interface BrowserTabItem {
  value: string;
  label: string;
  content?: ReactNode;
  disabled?: boolean;
}

export interface BrowserTabsOptions {
  items: BrowserTabItem[];
  defaultValue?: string;
  value?: string;
  /** Accessible name for the tab list. */
  ariaLabel?: string;
  onValueChange?: (value: string) => void;
}

/** Mount Prism Tabs into an application-owned container. */
export function mountTabs(container: HTMLElement, options: BrowserTabsOptions) {
  const root = createRoot(container);
  root.render(
    <Tabs.Root
      defaultValue={options.defaultValue}
      value={options.value}
      onValueChange={(value) => options.onValueChange?.(String(value))}
    >
      <Tabs.List aria-label={options.ariaLabel}>
        {options.items.map((item) => (
          <Tabs.Tab key={item.value} value={item.value} disabled={item.disabled}>{item.label}</Tabs.Tab>
        ))}
      </Tabs.List>
      {options.items.map((item) => (
        <Tabs.Panel key={item.value} value={item.value}>{item.content ?? item.label}</Tabs.Panel>
      ))}
    </Tabs.Root>,
  );
  return () => root.unmount();
}
