import { createRoot } from 'react-dom/client';
import { Dialog, type DialogProps } from '../kit/dialog.js';
import { I18nProvider, resolvePrismMessages, type PartialPrismMessages, type PrismLocale } from '../kit/i18n.js';

export interface BrowserDialogOptions {
  trigger: string;
  title: string;
  description?: string;
  body?: string;
  closeLabel?: string;
  locale?: PrismLocale;
  messages?: PartialPrismMessages;
  onOpenChange?: DialogProps['onOpenChange'];
}

export function mountDialog(container: HTMLElement, options: BrowserDialogOptions) {
  const root = createRoot(container);
  const messages = resolvePrismMessages(options.locale, options.messages);
  const tree = (
    <Dialog onOpenChange={options.onOpenChange}>
      <Dialog.Trigger className="prism-button" data-variant="primary">{options.trigger}</Dialog.Trigger>
      <Dialog.Content title={options.title} description={options.description}
        container={container.closest<HTMLElement>('[data-prism-theme]') ?? undefined}
        footer={<Dialog.Close className="prism-button">{options.closeLabel ?? messages.dialog.done}</Dialog.Close>}>
        {options.body}
      </Dialog.Content>
    </Dialog>
  );
  root.render(
    options.locale != null || options.messages != null
      ? <I18nProvider locale={options.locale} messages={options.messages}>{tree}</I18nProvider>
      : tree,
  );
  return () => root.unmount();
}
