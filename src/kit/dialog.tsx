import { Dialog as Primitive } from '@base-ui/react/dialog';
import type { ReactNode } from 'react';
import { useOptionalTheme } from '../react/theme.js';

export type DialogProps = Primitive.Root.Props;
export type DialogTriggerProps = Primitive.Trigger.Props;
export interface DialogContentProps {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** Pass a container when tokens are scoped outside the Prism ThemeProvider. */
  container?: Primitive.Portal.Props['container'];
}

function DialogContent({ title, description, children, footer, container }: DialogContentProps) {
  const theme = useOptionalTheme();
  return (
    <Primitive.Portal container={container}>
      <Primitive.Backdrop forceRender className="prism-dialog-backdrop" data-prism-theme={theme?.resolved} />
      <Primitive.Popup data-prism-theme={theme?.resolved} className="prism-dialog-popup prism-root prism-dialog__panel prism-edge">
        <header className="prism-dialog__header">
          <div>
            <Primitive.Title className="prism-dialog__title">{title}</Primitive.Title>
            {description != null && <Primitive.Description className="prism-dialog__description">{description}</Primitive.Description>}
          </div>
          <Primitive.Close className="prism-button prism-dialog__close" data-size="sm" aria-label="Close">×</Primitive.Close>
        </header>
        {children != null && <div className="prism-dialog__body">{children}</div>}
        {footer != null && <footer className="prism-dialog__footer">{footer}</footer>}
      </Primitive.Popup>
    </Primitive.Portal>
  );
}

export const Dialog = Object.assign(function Dialog(props: DialogProps) {
  return <Primitive.Root {...props} />;
}, { Trigger: Primitive.Trigger, Content: DialogContent, Close: Primitive.Close });
