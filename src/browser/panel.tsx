import { createRoot } from 'react-dom/client';
import type { ReactNode } from 'react';
import { Panel, type PanelBodyPadding, type PanelSize, type PanelVariant } from '../kit/panel.js';
import { I18nProvider, type PartialPrismMessages, type PrismLocale } from '../kit/i18n.js';

export interface BrowserPanelOptions {
  title?: string;
  /** Optional icon node rendered before the title. */
  icon?: ReactNode;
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
  flush?: boolean;
  bodyPadding?: PanelBodyPadding;
  divider?: boolean;
  stickyHeader?: boolean;
  collapsible?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  loading?: boolean;
  empty?: ReactNode;
  className?: string;
  locale?: PrismLocale;
  messages?: PartialPrismMessages;
}

/** Mount a Prism Panel into an application-owned container. */
export function mountPanel(container: HTMLElement, options: BrowserPanelOptions = {}) {
  const root = createRoot(container);
  const content = options.body ?? options.children;
  const tree = (
    <Panel
      variant={options.variant}
      size={options.size}
      edge={options.edge}
      interactive={options.interactive}
      flush={options.flush}
      bodyPadding={options.bodyPadding}
      divider={options.divider}
      stickyHeader={options.stickyHeader}
      collapsible={options.collapsible}
      open={options.open}
      defaultOpen={options.defaultOpen}
      onOpenChange={options.onOpenChange}
      loading={options.loading}
      empty={options.empty}
      className={options.className}
    >
      {(options.title != null || options.description != null || options.actions != null) && (
        <Panel.Header>
          {options.title != null && <Panel.Title icon={options.icon}>{options.title}</Panel.Title>}
          {options.description != null && <Panel.Description>{options.description}</Panel.Description>}
          {options.actions != null && <Panel.Actions>{options.actions}</Panel.Actions>}
        </Panel.Header>
      )}
      {(content != null || options.loading || options.empty != null) && <Panel.Body>{content}</Panel.Body>}
      {options.footer != null && <Panel.Footer>{options.footer}</Panel.Footer>}
    </Panel>
  );
  root.render(
    options.locale != null || options.messages != null
      ? <I18nProvider locale={options.locale} messages={options.messages}>{tree}</I18nProvider>
      : tree,
  );
  return () => root.unmount();
}
