import { createRoot } from 'react-dom/client';
import { AlertDialog, type AlertDialogProps } from '../kit/alert-dialog.js';
import { I18nProvider, resolvePrismMessages, type PartialPrismMessages, type PrismLocale } from '../kit/i18n.js';

export interface BrowserAlertDialogOptions {
  trigger: string;
  title: string;
  description?: string;
  body?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  locale?: PrismLocale;
  messages?: PartialPrismMessages;
  tone?: 'default' | 'danger';
  onConfirm?: () => void;
  onOpenChange?: AlertDialogProps['onOpenChange'];
}

/** Mount a Prism AlertDialog into an application-owned container. */
export function mountAlertDialog(container: HTMLElement, options: BrowserAlertDialogOptions) {
  const root = createRoot(container);
  const messages = resolvePrismMessages(options.locale, options.messages);
  const tree = (
    <AlertDialog onOpenChange={options.onOpenChange}>
      <AlertDialog.Trigger className="prism-button" data-variant={options.tone === 'danger' ? 'danger' : 'secondary'}>
        {options.trigger}
      </AlertDialog.Trigger>
      <AlertDialog.Content
        title={options.title}
        description={options.description}
        tone={options.tone}
        container={container.closest<HTMLElement>('[data-prism-theme]') ?? undefined}
        footer={
          <>
            <AlertDialog.Cancel className="prism-button">{options.cancelLabel ?? messages.alertDialog.cancel}</AlertDialog.Cancel>
            <AlertDialog.Action className="prism-button" onClick={() => options.onConfirm?.()}>
              {options.confirmLabel ?? messages.alertDialog.confirm}
            </AlertDialog.Action>
          </>
        }
      >
        {options.body}
      </AlertDialog.Content>
    </AlertDialog>
  );
  root.render(
    options.locale != null || options.messages != null
      ? <I18nProvider locale={options.locale} messages={options.messages}>{tree}</I18nProvider>
      : tree,
  );
  return () => root.unmount();
}
