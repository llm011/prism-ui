import { createRoot } from 'react-dom/client';
import { DropdownMenu } from '../kit/dropdown-menu.js';

export interface BrowserMenuItem {
  label: string;
  value?: string;
  disabled?: boolean;
  /** Called when the item is chosen. */
  onSelect?: () => void;
}

export interface BrowserDropdownMenuOptions {
  /** Trigger label. */
  trigger: string;
  items: BrowserMenuItem[];
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  arrow?: boolean;
  className?: string;
  /** Called with the chosen item's `value` (or `label` when no value is given). */
  onSelect?: (value: string) => void;
}

/** Mount a Prism Dropdown Menu into an application-owned container. */
export function mountDropdownMenu(container: HTMLElement, options: BrowserDropdownMenuOptions) {
  const root = createRoot(container);
  root.render(
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="prism-button">{options.trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Content
        container={container.closest<HTMLElement>('[data-prism-theme]') ?? undefined}
        side={options.side}
        align={options.align}
        sideOffset={options.sideOffset}
        arrow={options.arrow}
        className={options.className}
      >
        {options.items.map((item) => (
          <DropdownMenu.Item
            key={item.value ?? item.label}
            disabled={item.disabled}
            onClick={() => {
              item.onSelect?.();
              options.onSelect?.(item.value ?? item.label);
            }}
          >
            {item.label}
          </DropdownMenu.Item>
        ))}
      </DropdownMenu.Content>
    </DropdownMenu.Root>,
  );
  return () => root.unmount();
}
