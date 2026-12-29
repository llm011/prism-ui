import { AlertDialog as Primitive } from '@base-ui/react/alert-dialog';
import { forwardRef, type ReactNode } from 'react';
import { useOptionalTheme } from '../react/theme.js';

export type AlertDialogProps = Primitive.Root.Props;
export type AlertDialogTriggerProps = Primitive.Trigger.Props;

export interface AlertDialogContentProps {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Actions rendered in the footer, typically `AlertDialog.Cancel` / `AlertDialog.Action`. */
  footer?: ReactNode;
  /** Tint the header icon and accent for destructive confirmations. */
  tone?: 'default' | 'danger';
  /** Pass a container when tokens are scoped outside the Prism ThemeProvider. */
  container?: Primitive.Portal.Props['container'];
}

const Title = forwardRef<HTMLHeadingElement, Primitive.Title.Props>(function AlertDialogTitle({ className, ...props }, ref) {
  return <Primitive.Title {...props} ref={ref}
    className={(state) => ['prism-dialog__title', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
});

const Description = forwardRef<HTMLParagraphElement, Primitive.Description.Props>(function AlertDialogDescription({ className, ...props }, ref) {
  return <Primitive.Description {...props} ref={ref}
    className={(state) => ['prism-dialog__description', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
});

const Cancel = forwardRef<HTMLButtonElement, Primitive.Close.Props>(function AlertDialogCancel({ className, ...props }, ref) {
  return <Primitive.Close {...props} ref={ref}
    className={(state) => ['prism-button', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
});

const Action = forwardRef<HTMLButtonElement, Primitive.Close.Props>(function AlertDialogAction({ className, ...props }, ref) {
  return <Primitive.Close {...props} ref={ref} data-variant="primary"
    className={(state) => ['prism-button', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
});

const Trigger = Primitive.Trigger;

function Content({ title, description, children, footer, tone = 'default', container }: AlertDialogContentProps) {
  const theme = useOptionalTheme();
  return (
    <Primitive.Portal container={container}>
      <Primitive.Backdrop forceRender className="prism-dialog-backdrop" data-prism-theme={theme?.resolved} />
      <Primitive.Popup data-prism-theme={theme?.resolved}
        className="prism-dialog-popup prism-root prism-dialog__panel prism-edge prism-alert-dialog"
        data-tone={tone}>
        <header className="prism-dialog__header prism-alert-dialog__header">
          <div className="prism-alert-dialog__heading">
            <span className="prism-alert-dialog__icon" aria-hidden="true">{tone === 'danger' ? '!' : 'i'}</span>
            <div>
              <Title>{title}</Title>
              {description != null && <Description>{description}</Description>}
            </div>
          </div>
        </header>
        {children != null && <div className="prism-dialog__body">{children}</div>}
        {footer != null && <footer className="prism-dialog__footer">{footer}</footer>}
      </Primitive.Popup>
    </Primitive.Portal>
  );
}

export const AlertDialog = Object.assign(
  function AlertDialog(props: AlertDialogProps) {
    return <Primitive.Root {...props} />;
  },
  { Trigger, Content, Cancel, Action, Title, Description },
);
