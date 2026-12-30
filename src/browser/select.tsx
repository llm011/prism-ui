import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import { Select } from '../kit/select.js';
import { I18nProvider, resolvePrismMessages, type PartialPrismMessages, type PrismLocale } from '../kit/i18n.js';

export interface BrowserSelectItem {
  value: string;
  label: string;
  disabled?: boolean;
}

/** Returned by `mountSelect`: call it to unmount; `update` pushes new options. */
export interface BrowserSelectHandle {
  (): void;
  /** Replace options (for example a controlled `value`) without re-mounting. */
  update(next: Partial<BrowserSelectOptions>): void;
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
  locale?: PrismLocale;
  messages?: PartialPrismMessages;
  onValueChange?: (value: string | null) => void;
}

/** Mount a Prism Select into an application-owned container. */
export function mountSelect(container: HTMLElement, options: BrowserSelectOptions) {
  const root = createRoot(container);
  let current = options;

  // The React Select is controlled through `value`. An uncontrolled host uses
  // `defaultValue`; a controlled one passes `value` and updates it from
  // `onValueChange` (or `update`), without re-mounting the whole tree.
  function Mounted() {
    const messages = resolvePrismMessages(current.locale, current.messages);
    const tree = (
      <Select.Root
        items={current.items}
        name={current.name}
        defaultValue={current.defaultValue}
        value={current.value}
        disabled={current.disabled}
        onValueChange={(value) => current.onValueChange?.(value as string | null)}
      >
        {current.label != null && <Select.Label>{current.label}</Select.Label>}
        <Select.Trigger aria-label={current.label ?? current.placeholder} disabled={current.disabled}>
          <Select.Value placeholder={current.placeholder ?? messages.select.placeholder} />
        </Select.Trigger>
        <Select.Content container={container.closest<HTMLElement>('[data-prism-theme]') ?? undefined}>
          {current.items.map((item) => (
            <Select.Item key={item.value} value={item.value} disabled={item.disabled}>{item.label}</Select.Item>
          ))}
        </Select.Content>
      </Select.Root>
    );
    return current.locale != null || current.messages != null
      ? <I18nProvider locale={current.locale} messages={current.messages}>{tree}</I18nProvider>
      : tree;
  }

  // A version state forces the inner tree to re-render when `update` is called.
  let bump: (() => void) | null = null;
  function Versioned() {
    const [, setTick] = useState(0);
    bump = () => setTick((t) => t + 1);
    return <Mounted />;
  }

  root.render(<Versioned />);
  const unmount = () => root.unmount();
  const handle = Object.assign(unmount, {
    update(next: Partial<BrowserSelectOptions>) {
      current = { ...current, ...next };
      bump?.();
    },
  });
  return handle satisfies BrowserSelectHandle;
}
