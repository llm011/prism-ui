import { createRoot } from 'react-dom/client';
import { useId } from 'react';
import { Tooltip } from '../kit/tooltip.js';

export interface BrowserTooltipOptions {
  /** Trigger label. */
  trigger: string;
  /** Tooltip text. */
  content: string;
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  /** Render the arrow pointing back to the trigger. */
  arrow?: boolean;
  className?: string;
  /** Description id; generated when omitted. */
  id?: string;
}

/** Mount a Prism Tooltip into an application-owned container. */
export function mountTooltip(container: HTMLElement, options: BrowserTooltipOptions) {
  const root = createRoot(container);
  const { trigger, content, side, align, sideOffset, arrow, className, id: idProp } = options;

  function Mounted() {
    const autoId = useId();
    const id = idProp ?? autoId;
    return (
      <Tooltip.Provider delay={300}>
        <Tooltip.Root>
          <Tooltip.Trigger className="prism-button" aria-describedby={id}>{trigger}</Tooltip.Trigger>
          <Tooltip.Content
            id={id}
            side={side}
            align={align}
            sideOffset={sideOffset}
            arrow={arrow}
            className={className}
            container={container.closest<HTMLElement>('[data-prism-theme]') ?? undefined}
          >
            {content}
          </Tooltip.Content>
        </Tooltip.Root>
      </Tooltip.Provider>
    );
  }

  root.render(<Mounted />);
  return () => root.unmount();
}
