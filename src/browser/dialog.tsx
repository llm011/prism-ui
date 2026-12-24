import { createRoot } from 'react-dom/client';
import { Dialog, type DialogProps } from '../kit/dialog.js';

export interface BrowserDialogOptions {
  trigger: string;
  title: string;
  description?: string;
  body?: string;
  closeLabel?: string;
  onOpenChange?: DialogProps['onOpenChange'];
}

export function mountDialog(container: HTMLElement, options: BrowserDialogOptions) {
  const root = createRoot(container);
  root.render(<Dialog onOpenChange={options.onOpenChange}>
    <Dialog.Trigger className="prism-button" data-variant="primary">{options.trigger}</Dialog.Trigger>
    <Dialog.Content title={options.title} description={options.description}
      container={container.closest<HTMLElement>('[data-prism-theme]') ?? undefined}
      footer={<Dialog.Close className="prism-button">{options.closeLabel ?? 'Done'}</Dialog.Close>}>
      {options.body}
    </Dialog.Content>
  </Dialog>);
  return () => root.unmount();
}
