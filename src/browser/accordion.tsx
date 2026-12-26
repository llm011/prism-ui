import { createRoot } from 'react-dom/client';
import { Accordion } from '../kit/accordion.js';

export interface BrowserAccordionItem {
  value: string;
  title: string;
  content: string;
}

export interface BrowserAccordionOptions {
  items: BrowserAccordionItem[];
  defaultValue?: string;
  value?: string;
  multiple?: boolean;
  disabled?: boolean;
  onValueChange?: (value: string | null) => void;
}

/** Mount a Prism Accordion into an application-owned container. */
export function mountAccordion(container: HTMLElement, options: BrowserAccordionOptions) {
  const root = createRoot(container);
  // Base UI models the root value as an array; the mount API takes a single
  // string (the first open item) and reports the first item back to callers.
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  root.render(
    <Accordion.Root
      defaultValue={options.defaultValue != null ? [options.defaultValue] : undefined}
      value={options.value != null ? [options.value] : undefined}
      multiple={options.multiple}
      disabled={options.disabled}
      onValueChange={(value) => options.onValueChange?.(first(value) ?? null)}
    >
      {options.items.map((item) => (
        <Accordion.Item key={item.value} value={item.value}>
          <Accordion.Header>
            <Accordion.Trigger>{item.title}</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>
            <p>{item.content}</p>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion.Root>,
  );
  return () => root.unmount();
}
