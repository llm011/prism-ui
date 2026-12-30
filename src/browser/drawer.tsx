import { createRoot } from 'react-dom/client';
import type { CSSProperties, ReactNode } from 'react';
import { Drawer, type DrawerProps, type DrawerSide, type DrawerSize } from '../kit/drawer.js';
import { I18nProvider, resolvePrismMessages, type PartialPrismMessages, type PrismLocale } from '../kit/i18n.js';

export interface BrowserDrawerOptions {
  trigger: string;
  title?: ReactNode;
  description?: ReactNode;
  body?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  side?: DrawerSide;
  size?: DrawerSize;
  closeLabel?: string;
  locale?: PrismLocale;
  messages?: PartialPrismMessages;
  style?: CSSProperties;
  className?: string;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: DrawerProps['onOpenChange'];
}

/** Mount a Prism Drawer into an application-owned container. */
export function mountDrawer(container: HTMLElement, options: BrowserDrawerOptions) {
  const root = createRoot(container);
  const content = options.body ?? options.children;
  const messages = resolvePrismMessages(options.locale, options.messages);
  const tree = (
    <Drawer defaultOpen={options.defaultOpen} open={options.open} onOpenChange={options.onOpenChange}>
      <Drawer.Trigger className="prism-button" data-variant="primary">
        {options.trigger}
      </Drawer.Trigger>
      <Drawer.Content
        side={options.side}
        size={options.size}
        title={options.title}
        description={options.description}
        closeLabel={options.closeLabel}
        style={options.style}
        className={options.className}
        container={container.closest<HTMLElement>('[data-prism-theme]') ?? undefined}
        footer={
          options.footer ?? (
            <Drawer.Close className="prism-button">{options.closeLabel ?? messages.drawer.done}</Drawer.Close>
          )
        }
      >
        {content}
      </Drawer.Content>
    </Drawer>
  );
  root.render(
    options.locale != null || options.messages != null
      ? <I18nProvider locale={options.locale} messages={options.messages}>{tree}</I18nProvider>
      : tree,
  );
  return () => root.unmount();
}
