import { createRoot } from 'react-dom/client';
import { AlertDialog, type AlertDialogProps } from '../kit/alert-dialog.js';

export interface BrowserAlertDialogOptions {
  trigger: string;
  title: string;
  description?: string;
  body?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
  onConfirm?: () => void;
  onOpenChange?: AlertDialogProps['onOpenChange'];
}

/** Mount a Prism AlertDialog into an application-owned container. */
export function mountAlertDialog(container: HTMLElement, options: BrowserAlertDialogOptions) {
  const root = createRoot(container);
  root.render(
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
            <AlertDialog.Cancel className="prism-button">{options.cancelLabel ?? 'Cancel'}</AlertDialog.Cancel>
            <AlertDialog.Action className="prism-button" onClick={() => options.onConfirm?.()}>
              {options.confirmLabel ?? 'Confirm'}
            </AlertDialog.Action>
          </>
        }
      >
        {options.body}
      </AlertDialog.Content>
    </AlertDialog>,
  );
  return () => root.unmount();
}
