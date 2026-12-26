import { createRoot } from 'react-dom/client';
import type { ReactNode } from 'react';
import { PreviewCard } from '../kit/preview-card.js';

export interface BrowserPreviewCardOptions {
  /** Link/trigger text (HTML string). */
  trigger: string;
  /** Optional href; a preview trigger is an anchor. */
  href?: string;
  title?: string;
  description?: string;
  content?: ReactNode;
  body?: string;
  delay?: number;
  closeDelay?: number;
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
}

/** Mount a Prism PreviewCard (hover card) into an application-owned container. */
export function mountPreviewCard(container: HTMLElement, options: BrowserPreviewCardOptions) {
  const root = createRoot(container);
  root.render(
    <PreviewCard>
      <PreviewCard.Trigger className="prism-preview-card-trigger" href={options.href ?? '#'}
        delay={options.delay} closeDelay={options.closeDelay}>
        {options.trigger}
      </PreviewCard.Trigger>
      <PreviewCard.Content
        container={container.closest<HTMLElement>('[data-prism-theme]') ?? undefined}
        side={options.side}
        align={options.align}
      >
        {options.title != null && <p className="prism-preview-card__title">{options.title}</p>}
        {options.description != null && <p className="prism-preview-card__description">{options.description}</p>}
        {options.content ?? options.body}
      </PreviewCard.Content>
    </PreviewCard>,
  );
  return () => root.unmount();
}
