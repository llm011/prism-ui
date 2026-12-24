import { Tooltip as P } from '@base-ui/react/tooltip';
import { type ReactNode } from 'react';
import { useOptionalTheme } from '../react/theme.js';

export interface TooltipContentProps {
  children: ReactNode;
  /** Match the trigger’s aria-describedby to expose this description to assistive technology. */
  id?: string;
  container?: P.Portal.Props['container'];
  side?: P.Positioner.Props['side'];
}

function Content({ children, id, container, side = 'top' }: TooltipContentProps) {
  const theme = useOptionalTheme();
  return <P.Portal container={container} keepMounted={!!id}>
    <P.Positioner className="prism-float-positioner" side={side} sideOffset={6} collisionPadding={8}>
      <P.Popup id={id} role="tooltip" className="prism-root prism-float prism-tooltip" data-prism-theme={theme?.resolved}>{children}</P.Popup>
    </P.Positioner>
  </P.Portal>;
}

export const Tooltip = { Root: P.Root, Trigger: P.Trigger, Provider: P.Provider, Content };
