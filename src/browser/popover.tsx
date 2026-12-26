import { createRoot } from 'react-dom/client';
import type { ReactNode } from 'react';
import { Popover, type PopoverProps } from '../kit/popover.js';

export interface BrowserPopoverOptions {
  /** Trigger label (HTML string). */
  trigger: string;
  /** Popup body content. */
  content?: ReactNode;
  title?: string;
  description?: string;
  placeholder?: string;
  body?: string;
  closeLabel?: string;
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  onOpenChange?: PopoverProps['onOpenChange'];
}

/** Mount a Prism Popover into an application-owned container. */
export function mountPopover(container: HTMLElement, options: BrowserPopoverOptions) {
  const root = createRoot(container);
  root.render(
    <Popover onOpenChange={options.onOpenChange}>
      <Popover.Trigger className="prism-button" data-variant="secondary">{options.trigger}</Popover.Trigger>
      <Popover.Content
        container={container.closest<HTMLElement>('[data-prism-theme]') ?? undefined}
        side={options.side}
        align={options.align}
        title={options.title}
        description={options.description}
        footer={<Popover.Close className="prism-button" data-size="sm">{options.closeLabel ?? 'Close'}</Popover.Close>}
      >
        {options.content ?? options.body}
      </Popover.Content>
    </Popover>,
  );
  return () => root.unmount();
}
