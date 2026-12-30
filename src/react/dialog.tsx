import {
  createContext,
  cloneElement,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { DialogController, type DialogTriggerSource } from '../core/dialog.js';
import { usePrismMessages } from '../kit/i18n.js';

const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export interface DialogProps {
  /** Controlled open state. When omitted the dialog manages itself. */
  open?: boolean;
  /** Called when the user asks to close the dialog. */
  onClose?: (source: DialogTriggerSource) => void;
  /** Called after the dialog has opened. */
  onOpen?: () => void;
  /** Should contain a `Dialog.Trigger` and a `Dialog.Content`. */
  children?: ReactNode;
}

export interface DialogTriggerProps {
  /** A single focusable element that opens the dialog when activated. */
  children: ReactElement<TriggerChildProps>;
}

type TriggerChildProps = HTMLAttributes<HTMLElement>;

export interface DialogContentProps {
  /** Shown in the header. Also becomes the accessible name. */
  title: ReactNode;
  /** Optional supporting text under the title. */
  description?: ReactNode;
  /** Content between the header and footer. */
  children?: ReactNode;
  /** Right-aligned actions. */
  footer?: ReactNode;
  /** Accessible label for the close button (defaults to active i18n `dialog.close`). */
  closeLabel?: string;
}

export interface DialogContextValue {
  open: (trigger?: HTMLElement | null) => void;
  close: (source?: DialogTriggerSource) => void;
  isOpen: boolean;
  /** The element that opened the dialog; focus returns to it on close. */
  opener: HTMLElement | null;
}

const DialogContext = createContext<DialogContextValue | null>(null);

/**
 * Controls the enclosing `Dialog`. Use it for buttons inside the content,
 * such as a Cancel button, where `Dialog.Trigger` (which opens) is wrong.
 */
export function useDialog(): DialogContextValue {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error('useDialog() must be used inside <Dialog>.');
  return ctx;
}

/**
 * A modal dialog built on the native `<dialog>` element.
 *
 * Compound structure:
 *
 * ```tsx
 * <Dialog>
 *   <Dialog.Trigger><Button>Open</button></Dialog.Trigger>
 *   <Dialog.Content title="…">…</Dialog.Content>
 * </Dialog>
 * ```
 *
 * `Dialog` owns the open state. `Dialog.Trigger` opens it and remembers which
 * element was activated so focus returns there on close. `Dialog.Content`
 * renders the native `<dialog>`, which supplies the top layer, focus trapping
 * and Escape handling.
 */
export function Dialog({ open, onClose, onOpen, children }: DialogProps) {
  const [opener, setOpener] = useState<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const onOpenRef = useRef(onOpen);
  onCloseRef.current = onClose;
  onOpenRef.current = onOpen;

  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;

  const openDialog = useCallback(
    (trigger?: HTMLElement | null) => {
      setOpener(trigger ?? null);
      if (!isControlled) setInternalOpen(true);
    },
    [isControlled],
  );

  const closeDialog = useCallback(
    (source: DialogTriggerSource = 'programmatic') => {
      if (!isControlled) setInternalOpen(false);
      onCloseRef.current?.(source);
    },
    [isControlled],
  );

  const value = useMemo<DialogContextValue>(
    () => ({ open: openDialog, close: closeDialog, isOpen, opener }),
    [openDialog, closeDialog, isOpen, opener],
  );

  return <DialogContext.Provider value={value}>{children}</DialogContext.Provider>;
}

Dialog.Trigger = function DialogTrigger({ children }: DialogTriggerProps) {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error('<Dialog.Trigger> must be rendered inside <Dialog>.');
  if (!isValidElement(children)) throw new Error('<Dialog.Trigger> requires a single element child.');
  const child = children;
  return cloneElement(child, {
    onClick: (event: MouseEvent<HTMLElement>) => {
      child.props.onClick?.(event);
      if (event.defaultPrevented) return;
      ctx.open(event.currentTarget);
    },
    'aria-haspopup': 'dialog',
    'aria-expanded': ctx.isOpen,
  });
};

Dialog.Content = function DialogContent({ title, description, children, footer, closeLabel }: DialogContentProps) {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error('<Dialog.Content> must be rendered inside <Dialog>.');
  const messages = usePrismMessages();

  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const controllerRef = useRef<DialogController | null>(null);
  const { isOpen, close, opener } = ctx;

  // Commit state and aria-expanded before closing the native dialog. A controlled
  // owner may decline any of these dismissal requests.
  useClientLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const controller = new DialogController({
      onRequestClose: close,
      onClose: (source, managed) => {
        if (!managed) close(source);
      },
    });
    controllerRef.current = controller;
    const unbind = controller.bind(dialog);
    return () => {
      unbind();
      controllerRef.current = null;
    };
  }, [close]);

  // Mirror committed React state before the browser paints.
  useClientLayoutEffect(() => {
    const dialog = dialogRef.current;
    const controller = controllerRef.current;
    if (!dialog || !controller) return;
    if (isOpen && !dialog.open) controller.open(opener);
    else if (!isOpen && dialog.open) controller.close('programmatic');
  }, [isOpen, opener]);

  return (
    <dialog
      ref={dialogRef}
      className="prism-dialog prism-root"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
    >
      <div className="prism-dialog__panel prism-edge">
        <header className="prism-dialog__header">
          <div>
            <h2 className="prism-dialog__title" id={titleId}>
              {title}
            </h2>
            {description ? (
              <p className="prism-dialog__description" id={descId}>
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            data-size="sm"
            className="prism-button prism-dialog__close"
            aria-label={closeLabel ?? messages.dialog.close}
            onClick={() => close('close-button')}
          >
            ×
          </button>
        </header>
        {children ? <div className="prism-dialog__body">{children}</div> : null}
        {footer ? <footer className="prism-dialog__footer">{footer}</footer> : null}
      </div>
    </dialog>
  );
};

export type { DialogTriggerSource } from '../core/dialog.js';
