import { createRoot } from 'react-dom/client';
import type { ReactNode } from 'react';
import { Panel, type PanelSize, type PanelVariant } from '../kit/panel.js';

export interface BrowserPanelOptions {
  title?: string;
  description?: string;
  /** Header trailing content (text or React nodes), shown beside the title. */
  actions?: ReactNode;
  /** Plain-text body; alias `children` is accepted for parity with mountAlert. */
  body?: ReactNode;
  children?: ReactNode;
  /** Footer content (text or React nodes). */
  footer?: ReactNode;
  variant?: PanelVariant;
  size?: PanelSize;
  /** Render the prism refraction hairline and glass sheen (default true). */
  edge?: boolean;
  interactive?: boolean;
  className?: string;
}

/** Mount a Prism Panel into an application-owned container. */
export function mountPanel(container: HTMLElement, options: BrowserPanelOptions = {}) {
  const root = createRoot(container);
  const content = options.body ?? options.children;
  root.render(
    <Panel
      variant={options.variant}
      size={options.size}
      edge={options.edge}
      interactive={options.interactive}
      className={options.className}
    >
      {(options.title != null || options.description != null || options.actions != null) && (
        <Panel.Header>
          {options.title != null && <Panel.Title>{options.title}</Panel.Title>}
          {options.description != null && <Panel.Description>{options.description}</Panel.Description>}
          {options.actions != null && <Panel.Actions>{options.actions}</Panel.Actions>}
        </Panel.Header>
      )}
      {content != null && <Panel.Body>{content}</Panel.Body>}
      {options.footer != null && <Panel.Footer>{options.footer}</Panel.Footer>}
    </Panel>,
  );
  return () => root.unmount();
}
