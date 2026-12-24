import { Menu as P } from '@base-ui/react/menu';
import { forwardRef, type ReactNode } from 'react';
import { useOptionalTheme } from '../react/theme.js';

export interface DropdownMenuContentProps {
  children: ReactNode;
  container?: P.Portal.Props['container'];
  align?: P.Positioner.Props['align'];
}

function Content({ children, container, align = 'start' }: DropdownMenuContentProps) {
  const theme = useOptionalTheme();
  return <P.Portal container={container}>
    <P.Positioner className="prism-float-positioner" align={align} sideOffset={6} collisionPadding={8}>
      <P.Popup className="prism-root prism-float prism-menu" data-prism-theme={theme?.resolved}>{children}</P.Popup>
    </P.Positioner>
  </P.Portal>;
}

const Item = forwardRef<HTMLDivElement, P.Item.Props>(function DropdownMenuItem({ className, ...props }, ref) {
  return <P.Item {...props} ref={ref} className={(state) =>
    ['prism-menu-item', typeof className === 'function' ? className(state) : className].filter(Boolean).join(' ')} />;
});

export const DropdownMenu = { Root: P.Root, Trigger: P.Trigger, Item, Separator: P.Separator, Content };
