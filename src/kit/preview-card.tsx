import { PreviewCard as Primitive } from '@base-ui/react/preview-card';
import { forwardRef, type ReactNode } from 'react';
import { useOptionalTheme } from '../react/theme.js';

export type PreviewCardProps = Primitive.Root.Props;

export interface PreviewCardTriggerProps extends Primitive.Trigger.Props {
  /** How long the pointer must rest on the trigger before opening. Defaults to 300ms. */
  delay?: number;
  /** How long the popup stays open after the pointer leaves. Defaults to 200ms. */
  closeDelay?: number;
}

export interface PreviewCardContentProps {
  children: ReactNode;
  /** Optional portal target for hosts that scope their own Prism tokens. */
  container?: Primitive.Portal.Props['container'];
  side?: Primitive.Positioner.Props['side'];
  align?: Primitive.Positioner.Props['align'];
  sideOffset?: Primitive.Positioner.Props['sideOffset'];
  className?: string;
}

const Trigger = forwardRef<HTMLAnchorElement, PreviewCardTriggerProps>(function PreviewCardTrigger(
  { className, delay = 300, closeDelay = 200, ...props }, ref,
) {
  return <Primitive.Trigger {...props} ref={ref} delay={delay} closeDelay={closeDelay}
    className={(state) => ['prism-preview-card-trigger', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
});

function Content({ children, container, side = 'bottom', align = 'start', sideOffset = 6, className }: PreviewCardContentProps) {
  const theme = useOptionalTheme();
  return (
    <Primitive.Portal container={container}>
      <Primitive.Positioner className="prism-float-positioner" side={side} align={align} sideOffset={sideOffset} collisionPadding={8}>
        <Primitive.Popup className={['prism-root prism-float prism-preview-card', className].filter(Boolean).join(' ')}
          data-prism-theme={theme?.resolved}>
          {children}
        </Primitive.Popup>
      </Primitive.Positioner>
    </Primitive.Portal>
  );
}

export const PreviewCard = Object.assign(
  function PreviewCard(props: PreviewCardProps) {
    return <Primitive.Root {...props} />;
  },
  { Trigger, Content },
);
