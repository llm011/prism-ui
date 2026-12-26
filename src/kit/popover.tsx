import { Popover as Primitive } from '@base-ui/react/popover';
import { forwardRef, type ReactNode } from 'react';
import { useOptionalTheme } from '../react/theme.js';

export type PopoverProps = Primitive.Root.Props;
export type PopoverTriggerProps = Primitive.Trigger.Props;

export interface PopoverContentProps {
  children: ReactNode;
  /** Optional portal target for hosts that scope their own Prism tokens. */
  container?: Primitive.Portal.Props['container'];
  side?: Primitive.Positioner.Props['side'];
  align?: Primitive.Positioner.Props['align'];
  sideOffset?: Primitive.Positioner.Props['sideOffset'];
  /** Optional heading rendered as the accessible title of the popup. */
  title?: ReactNode;
  /** Optional supporting text rendered below the title. */
  description?: ReactNode;
  /** Optional footer, typically containing `Popover.Close`. */
  footer?: ReactNode;
  /** Extra class merged onto the popup element. */
  className?: string;
}

const Title = forwardRef<HTMLHeadingElement, Primitive.Title.Props>(function PopoverTitle({ className, ...props }, ref) {
  return <Primitive.Title {...props} ref={ref}
    className={(state) => ['prism-popover__title', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
});

const Description = forwardRef<HTMLParagraphElement, Primitive.Description.Props>(function PopoverDescription({ className, ...props }, ref) {
  return <Primitive.Description {...props} ref={ref}
    className={(state) => ['prism-popover__description', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
});

const Close = forwardRef<HTMLButtonElement, Primitive.Close.Props>(function PopoverClose({ className, ...props }, ref) {
  return <Primitive.Close {...props} ref={ref}
    className={(state) => ['prism-button prism-popover__close', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
});

function Content({ children, container, side = 'bottom', align = 'start', sideOffset = 6, title, description, footer, className }: PopoverContentProps) {
  const theme = useOptionalTheme();
  return (
    <Primitive.Portal container={container}>
      <Primitive.Positioner className="prism-float-positioner" side={side} align={align} sideOffset={sideOffset} collisionPadding={8}>
        <Primitive.Popup className={['prism-root prism-float prism-popover', className].filter(Boolean).join(' ')} data-prism-theme={theme?.resolved}>
          {(title != null || description != null) && (
            <header className="prism-popover__header">
              {title != null && <Title className="prism-popover__title">{title}</Title>}
              {description != null && <Description className="prism-popover__description">{description}</Description>}
            </header>
          )}
          <div className="prism-popover__body">{children}</div>
          {footer != null && <footer className="prism-popover__footer">{footer}</footer>}
        </Primitive.Popup>
      </Primitive.Positioner>
    </Primitive.Portal>
  );
}

export const Popover = Object.assign(
  function Popover(props: PopoverProps) {
    return <Primitive.Root {...props} />;
  },
  { Trigger: Primitive.Trigger, Content, Close, Title, Description },
);
