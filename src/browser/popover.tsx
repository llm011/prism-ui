import { createRoot } from 'react-dom/client';
import type { ReactNode } from 'react';
import { Popover, type PopoverProps } from '../kit/popover.js';
import { I18nProvider, resolvePrismMessages, type PartialPrismMessages, type PrismLocale } from '../kit/i18n.js';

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
  locale?: PrismLocale;
  messages?: PartialPrismMessages;
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  onOpenChange?: PopoverProps['onOpenChange'];
}

/** Mount a Prism Popover into an application-owned container. */
export function mountPopover(container: HTMLElement, options: BrowserPopoverOptions) {
  const root = createRoot(container);
  const messages = resolvePrismMessages(options.locale, options.messages);
  const tree = (
    <Popover onOpenChange={options.onOpenChange}>
      <Popover.Trigger className="prism-button" data-variant="secondary">{options.trigger}</Popover.Trigger>
      <Popover.Content
        container={container.closest<HTMLElement>('[data-prism-theme]') ?? undefined}
        side={options.side}
        align={options.align}
        title={options.title}
        description={options.description}
        footer={<Popover.Close className="prism-button" data-size="sm">{options.closeLabel ?? messages.popover.close}</Popover.Close>}
      >
        {options.content ?? options.body}
      </Popover.Content>
    </Popover>
  );
  root.render(
    options.locale != null || options.messages != null
      ? <I18nProvider locale={options.locale} messages={options.messages}>{tree}</I18nProvider>
      : tree,
  );
  return () => root.unmount();
}
