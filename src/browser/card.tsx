import { createRoot } from 'react-dom/client';
import { Card } from '../kit/card.js';

export interface BrowserCardOptions {
  title?: string;
  description?: string;
  /** Plain-text content body. */
  body?: string;
  /** Text or markup for the card footer. */
  footer?: string;
  /** Render the prism refraction edge and glass sheen (default true). */
  edge?: boolean;
}

/** Mount a Prism Card into an application-owned container. */
export function mountCard(container: HTMLElement, options: BrowserCardOptions = {}) {
  const root = createRoot(container);
  root.render(
    <Card edge={options.edge}>
      {options.title != null && (
        <Card.Header>
          <Card.Title>{options.title}</Card.Title>
          {options.description != null && <Card.Description>{options.description}</Card.Description>}
        </Card.Header>
      )}
      {options.body != null && <Card.Content>{options.body}</Card.Content>}
      {options.footer != null && <Card.Footer>{options.footer}</Card.Footer>}
    </Card>,
  );
  return () => root.unmount();
}
