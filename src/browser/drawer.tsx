import { createRoot } from 'react-dom/client';
import type { CSSProperties, ReactNode } from 'react';
import { Drawer, type DrawerProps, type DrawerSide, type DrawerSize } from '../kit/drawer.js';

export interface BrowserDrawerOptions {
  trigger: string;
  title?: ReactNode;
  description?: ReactNode;
  body?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  side?: DrawerSide;
  size?: DrawerSize;
  closeLabel?: string;
  style?: CSSProperties;
  className?: string;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: DrawerProps['onOpenChange'];
}

/** Mount a Prism Drawer into an application-owned container. */
export function mountDrawer(container: HTMLElement, options: BrowserDrawerOptions) {
  const root = createRoot(container);
  const content = options.body ?? options.children;
  root.render(
    <Drawer defaultOpen={options.defaultOpen} open={options.open} onOpenChange={options.onOpenChange}>
      <Drawer.Trigger className="prism-button" data-variant="primary">
        {options.trigger}
      </Drawer.Trigger>
      <Drawer.Content
        side={options.side}
        size={options.size}
        title={options.title}
        description={options.description}
        closeLabel={options.closeLabel}
        style={options.style}
        className={options.className}
        container={container.closest<HTMLElement>('[data-prism-theme]') ?? undefined}
        footer={
          options.footer ?? (
            <Drawer.Close className="prism-button">{options.closeLabel ?? 'Done'}</Drawer.Close>
          )
        }
      >
        {content}
      </Drawer.Content>
    </Drawer>,
  );
  return () => root.unmount();
}
